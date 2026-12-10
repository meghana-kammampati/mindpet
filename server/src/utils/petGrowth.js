export function getStageForLevel(level) {
  if (level >= 9) return "Evolved Guardian";
  if (level >= 5) return "Teen";
  if (level >= 2) return "Baby";
  return "Egg";
}

export function clampStat(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export async function awardPetProgress(
  prisma,
  userId,
  {
    xpDelta = 0,
    coinsDelta = 0,
    hungerDelta = 0,
    happinessDelta = 0,
    energyDelta = 0,
  } = {}
) {
  let pet = await prisma.pet.findUnique({ where: { userId } });
  if (!pet) {
    pet = await prisma.pet.create({ data: { userId } });
  }

  const nextXp = Math.max(0, pet.xp + xpDelta);
  const nextLevel = Math.floor(nextXp / 100) + 1;
  const nextStage = getStageForLevel(nextLevel);
  const nextCoins = Math.max(0, pet.coins + coinsDelta);

  return prisma.pet.update({
    where: { userId },
    data: {
      xp: nextXp,
      level: nextLevel,
      stage: nextStage,
      coins: nextCoins,
      hunger: clampStat(pet.hunger + hungerDelta),
      happiness: clampStat(pet.happiness + happinessDelta),
      energy: clampStat(pet.energy + energyDelta),
    },
  });
}
