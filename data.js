async function loadCSV(filename) {
  const response = await fetch(`./${filename}?v=${Date.now()}`);

  if (!response.ok) {
    throw new Error(`Impossible de charger ${filename}`);
  }

  const text = await response.text();

  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(line => line.trim() !== "")
    .map(line => line.split(";").map(cell => cell.trim()));
}

async function loadData() {
  const scoreRows = await loadCSV("scoresjournees.csv");
  const rankRows = await loadCSV("classementjournees.csv");

  // Repérer automatiquement les lignes contenant les en-têtes
  const scoreHeaderIndex = scoreRows.findIndex(
    row => row[0] === "Journées"
  );

  const rankHeaderIndex = rankRows.findIndex(
    row => row[0] === "Journées"
  );

  if (scoreHeaderIndex === -1 || rankHeaderIndex === -1) {
    throw new Error("Impossible de trouver les en-têtes des CSV.");
  }

  const scoreHeaders = scoreRows[scoreHeaderIndex].slice(1);
  const rankHeaders = rankRows[rankHeaderIndex].slice(1);

  // Vérifier que les joueurs sont identiques dans les deux fichiers
  if (JSON.stringify(scoreHeaders) !== JSON.stringify(rankHeaders)) {
    throw new Error(
      "Les noms ou l'ordre des joueurs diffèrent entre les deux CSV."
    );
  }

  // Création automatique des 13 participants
  const players = scoreHeaders.map((name, index) => ({
    id: `p${index + 1}`,
    name: name
  }));

  const scoreData = scoreRows.slice(scoreHeaderIndex + 1);
  const rankData = rankRows.slice(rankHeaderIndex + 1);

  // Associer chaque classement à sa journée
  const rankByRound = {};

  rankData.forEach(row => {
    const round = Number(row[0].replace("J", ""));

    if (round > 0) {
      rankByRound[round] = row;
    }
  });

  // Construire les données utilisées par le Dashboard
  const rounds = scoreData.map(row => {
    const round = Number(row[0].replace("J", ""));
    const rankRow = rankByRound[round];

    if (!round || !rankRow) {
      return null;
    }

    const scores = {};
    const dailyRanks = {};

    players.forEach((player, index) => {
      const scoreValue = row[index + 1];
      const rankValue = rankRow[index + 1];

      scores[player.id] =
        scoreValue === "" ? 0 : Number(scoreValue);

      dailyRanks[player.id] =
        rankValue === "" || rankValue === undefined
          ? null
          : Number(rankValue);
    });

    return {
      round,
      scores,
      dailyRanks
    };
  }).filter(Boolean);

  return { players, rounds };
}

export const DATA = await loadData();
