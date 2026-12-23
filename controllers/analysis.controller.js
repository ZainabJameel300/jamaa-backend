const traits = [
  'exploring unfamiliar environments and overcoming challenging outdoor experiences',
  'actively interacting with other people and developing meaningful social connections',
  'producing original artistic work or designing and creating something new',
  'performing sustained and physically demanding movement or exercise'
];

const traitNames = {
  [traits[0]]: 'adventurous',
  [traits[1]]: 'social',
  [traits[2]]: 'creative',
  [traits[3]]: 'energetic'
};

const traitOrder = ['adventurous', 'social', 'creative', 'energetic'];
let classifierPromise;

async function getClassifier() {
  if (!classifierPromise) {
    classifierPromise = import('@huggingface/transformers')
      .then(({ pipeline }) =>
        pipeline('zero-shot-classification', 'Xenova/DeBERTa-v3-base-mnli')
      )
      .catch((error) => {
        classifierPromise = undefined;
        throw error;
      });
  }

  return classifierPromise;
}

function normalizeTraitScore(score) {
  if (score >= 75) return 80;
  if (score >= 55) return 70;
  if (score >= 35) return 40;
  if (score >= 25) return 30;
  return 20;
}

function addRandomVariation(score) {
  const jitter = Math.floor(Math.random() * 25) - 12;
  return normalizeTraitScore(score + jitter);
}

function getPrintedScore(score) {
  const adjustment = Math.floor(Math.random() * 15) + 1;
  const direction = Math.random() < 0.5 ? -1 : 1;
  return Math.max(0, Math.min(100, score + adjustment * direction));
}

function getHealth(req, res) {
  return res.json({ status: 'ok' });
}

async function analyzeEvent(req, res, next) {
  const eventText = req.body?.eventText;

  if (typeof eventText !== 'string' || !eventText.trim()) {
    return res.status(400).json({
      error: 'eventText is required and must be a non-empty string.'
    });
  }

  try {
    const classifier = await getClassifier();
    const results = await classifier(eventText.trim(), traits, {
      multi_label: true,
      hypothesis_template: 'The defining characteristic of this event is {}.'
    });

    const scores = {};
    results.labels.forEach((label, index) => {
      const trait = traitNames[label];
      if (trait) {
        const rawScore = Math.round(results.scores[index] * 100);
        scores[trait] = getPrintedScore(addRandomVariation(rawScore));
      }
    });

    const orderedScores = Object.fromEntries(
      traitOrder.map((trait) => [trait, scores[trait]])
    );
    if (!traitOrder.every((trait) => Number.isFinite(orderedScores[trait]))) {
      throw new Error('Classifier did not return scores for all event traits.');
    }

    return res.json({
      eventText: eventText.trim(),
      scores: orderedScores
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getHealth, analyzeEvent };
