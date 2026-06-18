const els = {
  version: document.querySelector("#version"),
  operatorSelect: document.querySelector("#operatorSelect"),
  weaponSearch: document.querySelector("#weaponSearch"),
  weaponSelect: document.querySelector("#weaponSelect"),
  sightSelect: document.querySelector("#sightSelect"),
  hipSens: document.querySelector("#hipSens"),
  operatorHip: document.querySelector("#operatorHip"),
  operatorAds: document.querySelector("#operatorAds"),
  hipFov: document.querySelector("#hipFov"),
  adsFovOverride: document.querySelector("#adsFovOverride"),
  aspectPreset: document.querySelector("#aspectPreset"),
  aspectCustom: document.querySelector("#aspectCustom"),
  cm360Result: document.querySelector("#cm360Result"),
  fovResult: document.querySelector("#fovResult"),
  modifierResult: document.querySelector("#modifierResult"),
  adsFovResult: document.querySelector("#adsFovResult"),
  hfovResult: document.querySelector("#hfovResult"),
  weaponId: document.querySelector("#weaponId"),
  weaponOperators: document.querySelector("#weaponOperators"),
  weaponSlot: document.querySelector("#weaponSlot"),
  weaponType: document.querySelector("#weaponType"),
  weaponFovs: document.querySelector("#weaponFovs"),
  sightFovAdd: document.querySelector("#sightFovAdd"),
  sightSensAdd: document.querySelector("#sightSensAdd"),
};

let data = { operators: [], weapons: [], sights: [] };
let filteredWeapons = [];

function numberValue(input, fallback) {
  const value = Number.parseFloat(input.value);
  return Number.isFinite(value) ? value : fallback;
}

function format(value, digits = 2) {
  if (!Number.isFinite(value)) return "-";
  return value.toFixed(digits).replace(/\.?0+$/, "");
}

function degToRad(value) {
  return (value * Math.PI) / 180;
}

function horizontalFov(verticalFov, aspect) {
  return 2 * Math.atan(Math.tan(degToRad(verticalFov) / 2) * aspect) * 180 / Math.PI;
}

function option(label, value) {
  const el = document.createElement("option");
  el.textContent = label;
  el.value = value;
  return el;
}

function fillWeapons() {
  const query = els.weaponSearch.value.trim().toLowerCase();
  const selected = els.weaponSelect.value;
  const operatorId = els.operatorSelect.value;
  filteredWeapons = data.weapons.filter((weapon) => {
    const operatorNames = weapon.operators?.map((operator) => operator.callsign).join(" ") || "";
    const haystack = `${weapon.id} ${weapon.nameRu || ""} ${weapon.visual} ${weapon.technicalName || ""} ${weapon.itemType} ${weapon.slot} ${operatorNames}`.toLowerCase();
    const matchesQuery = haystack.includes(query);
    const matchesOperator = !operatorId || weapon.operators?.some((operator) => operator.id === operatorId);
    return matchesQuery && matchesOperator;
  });

  els.weaponSelect.replaceChildren();
  for (const weapon of filteredWeapons) {
    els.weaponSelect.append(option(weapon.label, weapon.id));
  }

  if (filteredWeapons.some((weapon) => weapon.id === selected)) {
    els.weaponSelect.value = selected;
  }

  if (!els.weaponSelect.value && filteredWeapons[0]) {
    els.weaponSelect.value = filteredWeapons[0].id;
  }
}

function fillOperators() {
  els.operatorSelect.replaceChildren(option("Все оперативники", ""));
  for (const operator of data.operators) {
    const role = operator.roleRu || operator.role;
    els.operatorSelect.append(option(`${operator.callsign} — ${role}`, operator.id));
  }
}

function compatibleSights(weapon) {
  const moduleIds = new Set(weapon?.modules || []);
  return data.sights.filter((sight) => moduleIds.has(sight.id));
}

function fillSights() {
  const weapon = currentWeapon();
  const selected = els.sightSelect.value;
  const sights = compatibleSights(weapon);

  els.sightSelect.replaceChildren(option("Без поправки прицела", ""));
  for (const sight of sights) {
    els.sightSelect.append(option(sight.label, sight.id));
  }

  if (sights.some((sight) => sight.id === selected)) {
    els.sightSelect.value = selected;
  }
}

function currentWeapon() {
  return data.weapons.find((weapon) => weapon.id === els.weaponSelect.value) || filteredWeapons[0];
}

function currentSight() {
  return data.sights.find((sight) => sight.id === els.sightSelect.value) || null;
}

function aspect() {
  if (els.aspectPreset.value === "custom") {
    return numberValue(els.aspectCustom, 16 / 9);
  }
  return Number.parseFloat(els.aspectPreset.value);
}

function calculate() {
  const weapon = currentWeapon();
  if (!weapon) return;

  const sight = currentSight();
  const hipSensitivity = numberValue(els.hipSens, 22);
  const operatorHip = numberValue(els.operatorHip, 50);
  const operatorAds = numberValue(els.operatorAds, 50);
  const hipFov = numberValue(els.hipFov, 57);
  const sightFovAdd = sight?.fovSniperAdd || 0;
  const sightSensAdd = sight?.aimSensitivityModifierAdd || 0;
  const modifier = weapon.aimSensitivityModifier + sightSensAdd;
  const autoAdsFov = (weapon.sniperFov ?? weapon.aimFov ?? weapon.standardFov ?? 35) + sightFovAdd;
  const adsFov = numberValue(els.adsFovOverride, autoAdsFov);
  const ratio = operatorHip / (operatorAds * modifier);
  const cm360 = hipSensitivity * ratio;
  const fovMatched = cm360 * Math.tan(degToRad(adsFov) / 2) / Math.tan(degToRad(hipFov) / 2);
  const hFov = horizontalFov(adsFov, aspect());

  els.cm360Result.textContent = format(cm360, 2);
  els.fovResult.textContent = format(fovMatched, 2);
  els.modifierResult.textContent = format(modifier, 3);
  els.adsFovResult.textContent = format(adsFov, 2);
  els.hfovResult.textContent = `hFOV ${format(hFov, 2)}`;

  els.weaponId.textContent = weapon.id;
  els.weaponOperators.textContent = weapon.operators?.length
    ? weapon.operators.map((operator) => `${operator.callsign} (${operator.roleRu || operator.role})`).join(", ")
    : "-";
  els.weaponSlot.textContent = weapon.slot || "-";
  els.weaponType.textContent = weapon.itemType || "-";
  els.weaponFovs.textContent = `${format(weapon.standardFov)} / ${format(weapon.aimFov)} / ${format(weapon.sniperFov)}`;
  els.sightFovAdd.textContent = sight ? format(sightFovAdd, 2) : "0";
  els.sightSensAdd.textContent = sight ? format(sightSensAdd, 3) : "0";
}

function onAspectChange() {
  const custom = els.aspectPreset.value === "custom";
  els.aspectCustom.disabled = !custom;
  calculate();
}

async function init() {
  const response = await fetch("weapons.json");
  data = await response.json();
  els.version.textContent = data.version;
  fillOperators();

  const almaz = data.operators.find((operator) => operator.id === "fsb2016g" || operator.callsign === "Алмаз");
  if (almaz) els.operatorSelect.value = almaz.id;

  fillWeapons();

  const pkpm = data.weapons.find((weapon) => weapon.id === "pkpm_custom") || data.weapons.find((weapon) => weapon.id.includes("pkpm"));
  if (pkpm) els.weaponSelect.value = pkpm.id;

  fillSights();

  const exps = data.sights.find((sight) => sight.id === "EOTechEXPS3_top");
  if (exps && compatibleSights(currentWeapon()).some((sight) => sight.id === exps.id)) {
    els.sightSelect.value = exps.id;
  }

  calculate();
}

for (const el of [
  els.operatorSelect,
  els.weaponSelect,
  els.sightSelect,
  els.hipSens,
  els.operatorHip,
  els.operatorAds,
  els.hipFov,
  els.adsFovOverride,
  els.aspectCustom,
]) {
  el.addEventListener("input", calculate);
}

els.operatorSelect.addEventListener("change", () => {
  fillWeapons();
  fillSights();
  calculate();
});

els.weaponSelect.addEventListener("change", () => {
  fillSights();
  calculate();
});

els.weaponSearch.addEventListener("input", () => {
  fillWeapons();
  fillSights();
  calculate();
});

els.aspectPreset.addEventListener("change", onAspectChange);

init().catch((error) => {
  console.error(error);
  els.version.textContent = "data load error";
});
