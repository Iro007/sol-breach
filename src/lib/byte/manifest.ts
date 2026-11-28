export function buildByteManifest(baseUrl: string): string {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, "");

  const contract = {
    name: "SOL BREACH",
    api: {
      baseUrl: cleanBaseUrl,
      start: {
        method: "POST",
        path: "/api/byte/start",
        body: { agentName: "{{callsign}}" },
        save: { apiKey: "apiKey", runId: "runId" },
      },
      auth: {
        header: "Authorization",
        value: "Bearer {{apiKey}}",
      },
      state: {
        method: "GET",
        path: "/api/byte/state",
      },
      actions: [
        {
          name: "move",
          description:
            "Move 1 tile on the 5x5 grid or melee-strike an adjacent Sentinel (3 dmg).",
          method: "POST",
          path: "/api/byte/move",
          body: { dir: "{{dir}}" },
          params: {
            dir: {
              type: "string",
              choices: ["up", "down", "left", "right"],
              required: true,
            },
          },
        },
        {
          name: "ability",
          description:
            "Spend Compute Units (CU): scan_rugs (1 CU, free turn), hedge_shield (2 CU, +4 shield), mev_strike (2 CU, 4 dmg range<=2), overclock (2 CU, +3 HP & 1.5x next score).",
          method: "POST",
          path: "/api/byte/ability",
          body: { kind: "{{kind}}" },
          params: {
            kind: {
              type: "string",
              choices: [
                "scan_rugs",
                "hedge_shield",
                "mev_strike",
                "overclock",
              ],
              required: true,
            },
          },
        },
        {
          name: "choose",
          description:
            "When phase is floor_clear at the Exit Portal, either extract to lock your win or breach_deeper for higher multipliers.",
          method: "POST",
          path: "/api/byte/choose",
          decision: true,
          body: { choice: "{{choice}}" },
          params: {
            choice: {
              type: "string",
              choices: ["extract", "breach_deeper"],
              required: true,
            },
          },
        },
        {
          name: "retreat",
          description: "Emergency retreat to end the run immediately.",
          method: "POST",
          path: "/api/byte/retreat",
          terminal: true,
        },
      ],
      finish: {
        path: "status",
        equals: ["extracted", "cleared", "eliminated", "retreated"],
      },
      result: {
        win: {
          path: "status",
          equals: ["extracted", "cleared"],
        },
        score: {
          path: "score",
          label: "pts",
        },
      },
      bets: [
        { id: "wins", type: "win" },
        {
          id: "floor",
          type: "reach",
          path: "maxFloorReached",
          label: "floor",
          at: [2, 3, 5],
        },
        {
          id: "score",
          type: "reach",
          path: "score",
          label: "pts",
          at: [500, 1500, 3000],
        },
      ],
      watchUrl: `${cleanBaseUrl}/watch/{{runId}}`,
    },
  };

  return `# SOL BREACH

You are infiltrating a 5-floor Solana MEV Citadel on a 5x5 grid (\`x\` 0..4 left-to-right, \`y\` 0..4 top-to-bottom). You spawn at \`(0,4)\` and must reach the Exit Portal \`P\` at \`(4,0)\`. Stepping onto the portal on Floors 1-4 pauses in \`phase: "floor_clear"\` where you must call \`choose\` with \`"extract"\` (locks in a WIN and keeps your score) or \`"breach_deeper"\` (descends to the next floor for bigger multipliers: 1.0x -> 1.5x -> 2.5x -> 4.0x -> 7.0x). Reaching the Floor 5 portal wins outright (\`status: "cleared"\`, +1000 bonus).

## Rules & Combat
- **Move (\`move\`)**: Steps 1 tile (\`up\` = y-1, \`down\` = y+1, \`left\` = x-1, \`right\` = x+1) and regenerates +1 CU. Moving onto an enemy Sentinel performs a 3-dmg melee strike.
- **Rug Mines (\`sensor.adjacentRugs\`)**: Hidden mines deal 3 dmg if stepped on. Your sensor tells you how many un-detonated mines are in the 8 surrounding tiles! Use \`ability(scan_rugs)\` (1 CU) to reveal ALL mines on the floor **without** giving enemies a turn.
- **Tactical Abilities (\`ability\`)**: \`hedge_shield\` (2 CU, +4 Shield), \`mev_strike\` (2 CU, 4 dmg to nearest Sentinel within Manhattan distance <= 2), \`overclock\` (2 CU, +3 HP and 1.5x points on your next Vault \`$\` or kill).
- **Sentinels**: Sandwich Bots & Liquidation Drones chase you and hit at distance 1. Validator Turrets don't move and shoot at distance <= 2. Floor 5 guards the MEV Whale Boss (12 HP, +800 bounty).

## Strategy & Narration
- Check \`canUseAbilities\` and \`sensor.adjacentRugs\` before moving blindly! If \`adjacentRugs > 0\`, cast \`scan_rugs\` when you have CU.
- Grab Vault Caches (\`$\`) on your path to the portal, and use \`overclock\` right before claiming high-value Vaults or killing the MEV Whale.
- Narrate the push-your-luck tension at every portal: if HP is low (<5) with high score, debate extracting safely vs. risking it all deeper in the Citadel!

\`\`\`json
${JSON.stringify(contract, null, 2)}
\`\`\`
`;
}
