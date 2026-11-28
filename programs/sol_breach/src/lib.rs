use anchor_lang::prelude::*;
use anchor_lang::system_program::{self, Transfer};

declare_id!("D8SxqMCjXCdeQ7qZNqPZjeQNLk1XQEKSi7j1DDEJHS1A");

pub const MAX_CALLSIGN_LEN: usize = 24;

#[program]
pub mod sol_breach {
    use super::*;

    /// Initializes the global ArenaConfig and derives the Vault PDA bump.
    pub fn initialize_arena(ctx: Context<InitializeArena>, entry_fee_lamports: u64) -> Result<()> {
        let config = &mut ctx.accounts.arena_config;
        config.authority = ctx.accounts.authority.key();
        config.entry_fee_lamports = entry_fee_lamports;
        config.vault_bump = ctx.bumps.vault;
        config.config_bump = ctx.bumps.arena_config;
        config.total_runs = 0;
        config.total_wins = 0;
        config.top_score = 0;
        config.top_player = Pubkey::default();
        config.top_callsign = String::new();
        Ok(())
    }

    /// Deposits Devnet SOL into the Arena Vault PDA prize pool.
    pub fn fund_vault(ctx: Context<FundVault>, amount: u64) -> Result<()> {
        require!(amount > 0, SolBreachError::InvalidAmount);

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.funder.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount)?;
        Ok(())
    }

    /// Opens an on-chain RunRecord PDA for a human player or Byte AI agent.
    pub fn start_run(
        ctx: Context<StartRun>,
        run_id_hash: [u8; 32],
        seed: u64,
        callsign: String,
        is_ai_agent: bool,
        stake_wager: bool,
    ) -> Result<()> {
        require!(
            callsign.len() <= MAX_CALLSIGN_LEN,
            SolBreachError::CallsignTooLong
        );

        let mut wager_lamports: u64 = 0;
        if stake_wager && ctx.accounts.arena_config.entry_fee_lamports > 0 {
            wager_lamports = ctx.accounts.arena_config.entry_fee_lamports;
            let cpi_ctx = CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.player.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            );
            system_program::transfer(cpi_ctx, wager_lamports)?;
        }

        let clock = Clock::get()?;
        let run = &mut ctx.accounts.run_record;
        run.run_id_hash = run_id_hash;
        run.player = ctx.accounts.player.key();
        run.callsign = callsign.clone();
        run.is_ai_agent = is_ai_agent;
        run.seed = seed;
        run.wager_lamports = wager_lamports;
        run.status = 0; // Active
        run.floor_reached = 1;
        run.final_score = 0;
        run.turns_taken = 0;
        run.moves_hash = [0u8; 32];
        run.payout_lamports = 0;
        run.started_at = clock.unix_timestamp;
        run.settled_at = 0;
        run.bump = ctx.bumps.run_record;

        emit!(RunStarted {
            run_id_hash,
            player: run.player,
            callsign,
            is_ai_agent,
            seed,
            wager_lamports,
        });

        Ok(())
    }

    /// Verifies and settles a completed run on-chain, updating global leaderboard and paying out staked wins.
    /// Outcome codes: 1 = Extracted, 2 = Cleared (Floor 5), 3 = Eliminated, 4 = Retreated.
    pub fn settle_run(
        ctx: Context<SettleRun>,
        _run_id_hash: [u8; 32],
        outcome: u8,
        floor_reached: u8,
        final_score: u64,
        turns_taken: u16,
        moves_hash: [u8; 32],
    ) -> Result<()> {
        let run = &mut ctx.accounts.run_record;
        require!(run.status == 0, SolBreachError::RunAlreadySettled);
        require!((1..=4).contains(&outcome), SolBreachError::InvalidOutcome);
        require!(
            (1..=5).contains(&floor_reached),
            SolBreachError::InvalidFloor
        );

        let signer_key = ctx.accounts.signer.key();
        let config = &mut ctx.accounts.arena_config;

        // Staked payouts require the arena authority; free runs can be settled by the player or authority.
        let is_authorized = signer_key == config.authority
            || (signer_key == run.player && run.wager_lamports == 0);
        require!(is_authorized, SolBreachError::UnauthorizedSettler);

        let is_win = outcome == 1 || outcome == 2;
        let mut payout_lamports: u64 = 0;

        if is_win && run.wager_lamports > 0 {
            let multiplier_tenths = 10u64.saturating_add((floor_reached as u64).saturating_mul(5));
            let target_payout = run
                .wager_lamports
                .saturating_mul(multiplier_tenths)
                / 10;

            let rent_min = Rent::get()?.minimum_balance(0);
            let available = ctx
                .accounts
                .vault
                .lamports()
                .saturating_sub(rent_min);
            payout_lamports = target_payout.min(available);

            if payout_lamports > 0 {
                let vault_seeds: &[&[u8]] = &[b"vault", &[config.vault_bump]];
                let signer_seeds = &[vault_seeds];
                let cpi_ctx = CpiContext::new_with_signer(
                    ctx.accounts.system_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.vault.to_account_info(),
                        to: ctx.accounts.player.to_account_info(),
                    },
                    signer_seeds,
                );
                system_program::transfer(cpi_ctx, payout_lamports)?;
            }
        }

        let clock = Clock::get()?;
        run.status = outcome;
        run.floor_reached = floor_reached;
        run.final_score = final_score;
        run.turns_taken = turns_taken;
        run.moves_hash = moves_hash;
        run.payout_lamports = payout_lamports;
        run.settled_at = clock.unix_timestamp;

        config.total_runs = config.total_runs.saturating_add(1);
        if is_win {
            config.total_wins = config.total_wins.saturating_add(1);
        }
        if final_score > config.top_score {
            config.top_score = final_score;
            config.top_player = run.player;
            config.top_callsign = run.callsign.clone();
        }

        emit!(RunSettled {
            run_id_hash: run.run_id_hash,
            player: run.player,
            outcome,
            floor_reached,
            final_score,
            payout_lamports,
            moves_hash,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeArena<'info> {
    #[account(
        init,
        payer = authority,
        space = ArenaConfig::SPACE,
        seeds = [b"arena_config"],
        bump
    )]
    pub arena_config: Account<'info, ArenaConfig>,
    /// CHECK: System-owned PDA that holds SOL prize pool lamports.
    #[account(seeds = [b"vault"], bump)]
    pub vault: UncheckedAccount<'info>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FundVault<'info> {
    #[account(seeds = [b"arena_config"], bump = arena_config.config_bump)]
    pub arena_config: Account<'info, ArenaConfig>,
    /// CHECK: System-owned Vault PDA.
    #[account(mut, seeds = [b"vault"], bump = arena_config.vault_bump)]
    pub vault: UncheckedAccount<'info>,
    #[account(mut)]
    pub funder: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(run_id_hash: [u8; 32])]
pub struct StartRun<'info> {
    #[account(seeds = [b"arena_config"], bump = arena_config.config_bump)]
    pub arena_config: Account<'info, ArenaConfig>,
    #[account(
        init,
        payer = player,
        space = RunRecord::SPACE,
        seeds = [b"run_record", run_id_hash.as_ref()],
        bump
    )]
    pub run_record: Account<'info, RunRecord>,
    /// CHECK: System-owned Vault PDA.
    #[account(mut, seeds = [b"vault"], bump = arena_config.vault_bump)]
    pub vault: UncheckedAccount<'info>,
    #[account(mut)]
    pub player: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(run_id_hash: [u8; 32])]
pub struct SettleRun<'info> {
    #[account(mut, seeds = [b"arena_config"], bump = arena_config.config_bump)]
    pub arena_config: Account<'info, ArenaConfig>,
    #[account(
        mut,
        seeds = [b"run_record", run_id_hash.as_ref()],
        bump = run_record.bump,
        has_one = player
    )]
    pub run_record: Account<'info, RunRecord>,
    /// CHECK: System-owned Vault PDA.
    #[account(mut, seeds = [b"vault"], bump = arena_config.vault_bump)]
    pub vault: UncheckedAccount<'info>,
    /// CHECK: Verified via `has_one = player` on `run_record`.
    #[account(mut)]
    pub player: UncheckedAccount<'info>,
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct ArenaConfig {
    pub authority: Pubkey,
    pub entry_fee_lamports: u64,
    pub vault_bump: u8,
    pub config_bump: u8,
    pub total_runs: u64,
    pub total_wins: u64,
    pub top_score: u64,
    pub top_player: Pubkey,
    pub top_callsign: String,
}

impl ArenaConfig {
    pub const SPACE: usize = 8  // discriminator
        + 32 // authority
        + 8  // entry_fee_lamports
        + 1  // vault_bump
        + 1  // config_bump
        + 8  // total_runs
        + 8  // total_wins
        + 8  // top_score
        + 32 // top_player
        + 4 + MAX_CALLSIGN_LEN; // top_callsign
}

#[account]
pub struct RunRecord {
    pub run_id_hash: [u8; 32],
    pub player: Pubkey,
    pub callsign: String,
    pub is_ai_agent: bool,
    pub seed: u64,
    pub wager_lamports: u64,
    pub status: u8,
    pub floor_reached: u8,
    pub final_score: u64,
    pub turns_taken: u16,
    pub moves_hash: [u8; 32],
    pub payout_lamports: u64,
    pub started_at: i64,
    pub settled_at: i64,
    pub bump: u8,
}

impl RunRecord {
    pub const SPACE: usize = 8  // discriminator
        + 32 // run_id_hash
        + 32 // player
        + 4 + MAX_CALLSIGN_LEN // callsign
        + 1  // is_ai_agent
        + 8  // seed
        + 8  // wager_lamports
        + 1  // status
        + 1  // floor_reached
        + 8  // final_score
        + 2  // turns_taken
        + 32 // moves_hash
        + 8  // payout_lamports
        + 8  // started_at
        + 8  // settled_at
        + 1; // bump
}

#[event]
pub struct RunStarted {
    pub run_id_hash: [u8; 32],
    pub player: Pubkey,
    pub callsign: String,
    pub is_ai_agent: bool,
    pub seed: u64,
    pub wager_lamports: u64,
}

#[event]
pub struct RunSettled {
    pub run_id_hash: [u8; 32],
    pub player: Pubkey,
    pub outcome: u8,
    pub floor_reached: u8,
    pub final_score: u64,
    pub payout_lamports: u64,
    pub moves_hash: [u8; 32],
}

#[error_code]
pub enum SolBreachError {
    #[msg("Callsign must be 24 bytes or fewer.")]
    CallsignTooLong,
    #[msg("Run has already been settled.")]
    RunAlreadySettled,
    #[msg("Invalid outcome code (expected 1..=4).")]
    InvalidOutcome,
    #[msg("Invalid floor reached (expected 1..=5).")]
    InvalidFloor,
    #[msg("Signer is not authorized to settle this run.")]
    UnauthorizedSettler,
    #[msg("Amount must be greater than zero.")]
    InvalidAmount,
}
