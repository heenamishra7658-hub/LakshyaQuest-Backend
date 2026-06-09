function extractTopics(text) {
  if (!text) return [];

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const topics = [];

  for (const line of lines) {
    if (line.length < 3) continue;
    if (line.length > 80) continue;
    if (/^\d+$/.test(line)) continue;
    if (/www\.|http|@/i.test(line)) continue;

    const words = line.split(/\s+/);

    if (words.length > 10) continue;

    topics.push({
      name: line,
      subtopics: [],
      estimatedWeightage: 0,
    });
  }

  const unique = [
    ...new Map(
      topics.map((item) => [item.name.toLowerCase(), item])
    ).values(),
  ];

  return unique.slice(0, 25);
}

function getDefaultTopics() {
  return [];
}

module.exports = {
  extractTopics,
  getDefaultTopics,
};