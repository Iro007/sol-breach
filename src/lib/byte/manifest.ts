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

  return `# SOL BREACH: Caracas 2099

You are infiltrating 5 Venezuelan folklore arenas on a 5x5 grid (\`x\` 0..4 left-to-right, \`y\` 0..4 top-to-bottom): Mercado de Chacaíto (1.0x) -> Camino de la Sayona (1.5x) -> Santuario de Sorte (2.5x) -> Relámpagos del Catatumbo (5.0x) -> El llano del Silbón (10.0x). You spawn at \`(0,4)\` and must reach the Teleférico Portal \`P\` at \`(4,0)\`. Reaching the portal on Floors 1-4 pauses in \`phase: "floor_clear"\` where you must call \`choose\` with \`"extract"\` (locks a WIN) or \`"breach_deeper"\` (risks your score for higher point multipliers up to 10.0x). Reaching Floor 5 Portal wins outright (\`status: "cleared"\`, +1000 bonus).

## Rules & Combat
- **Move (\`move\`)**: Steps 1 tile (\`up\`=y-1, \`down\`=y+1, \`left\`=x-1, \`right\`=x+1) and regenerates +1 CU. Moving onto an enemy strikes for 3 dmg.
- **Bajón Eléctrico Mines (\`sensor.adjacentRugs\`)**: Hidden mines deal 3 dmg. Your radar shows how many un-detonated mines are in the 8 surrounding tiles! Use \`ability(scan_rugs)\` (1 CU) to reveal ALL mines on the floor **without** giving enemies a turn.
- **Tactical Abilities (\`ability\`)**: \`hedge_shield\` (2 CU, +4 Shield), \`mev_strike\` ("Rayo del Catatumbo", 2 CU, 4 dmg within distance <= 2), \`overclock\` ("Modo Guayoyo", 2 CU, +3 HP & 1.5x next Vault \`$\` or kill).
- **Enemies & Loot**: Grab Guayana SOL Vaults (\`$\`) and Arepa Energética Nodes (\`C\`, +HP/+CU). Beware Moto-Piratas, La Sayona / Dron de Alcabala, Antena Cantv-X (shoots at range <= 2), and Floor 5 Boss **El Silbón** (12 HP, +1000 bounty).

## Strategy & Narration
- Check \`canUseAbilities\` and \`sensor.adjacentRugs\` before moving! Cast \`scan_rugs\` if \`adjacentRugs > 0\`.
- Narrate the Venezuelan folklore & push-your-luck tension at every Teleférico Portal: debate extracting safely vs. risking everything for 5x-10x points against El Silbón!

\`\`\`json
${JSON.stringify(contract, null, 2)}
\`\`\`
`;
}
