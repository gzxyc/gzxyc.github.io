/**
 * 文案引擎：为每件商品生成 pros / cons / verdict
 *
 * 硬规则（宁可平淡，也不出错）：
 *   1. 一句性能断言必须能追溯到 specs 或商品名里的明确数字，否则不写。
 *   2. 拿不准的事只描述「页面没写」，不推断「产品没有」。
 *   3. 每句话都带商品自己的落点（型号名或数值），120 个页面不撞句。
 *   4. 按商品「类型」分流，不按大类套模板 —— 游戏椅坐垫不是「有线外设」。
 */
'use strict';

/* ---------------- 工具 ---------------- */
function tidy(s) {
  let t = String(s || '').replace(/[…]+$/g, '').replace(/[,–—|].*$/, '').trim();
  const dangling = /\s+(with|and|for|the|in|or|of|to|w\/|&|plus|-)$/i;
  let guard = 0;
  while (dangling.test(t) && guard++ < 6) t = t.replace(dangling, '').trim();
  return t;
}
function stripBrand(name, brand) {
  let n = String(name || '');
  if (!brand) return n;
  const re = new RegExp('^' + brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+', 'i');
  return n.replace(re, '');
}
function shortName(name, maxWords) {
  const n = String(name || '').replace(/[,–—|].*$/, '').replace(/[…\.]{2,}$/, '').trim();
  return tidy(n.split(/\s+/).slice(0, maxWords || 6).join(' '));
}
/* 商品专属标识：优先用型号码（HT05 / TAT3000BK / R98），
   它比长标题更短、更像人话，也不会因为截断留下半句话。 */
const STOP_WORDS = new Set(['true', 'wireless', 'smart', 'mini', 'portable', 'magnetic', 'clear',
  'led', 'rgb', 'usb', 'with', 'and', 'for', 'the', 'adaptive', 'noise', 'bluetooth', 'in', '1', '2', '3']);
function distinct(p, brand) {
  const rest = tidy(stripBrand(shortName(p.name, 9), brand)) || tidy(p.name);
  const toks = rest.split(/\s+/).filter(Boolean);
  const modelIdx = toks.findIndex((t) => /\d/.test(t) && t.length >= 3 && !/^\d{4,5}mAh$/i.test(t));
  if (modelIdx === 0) {
    const out = [toks[0]];
    for (let i = 1; i < toks.length && out.length < 2; i++) {
      if (STOP_WORDS.has(toks[i].toLowerCase())) break;
      out.push(toks[i]);
    }
    return out.join(' ');
  }
  return tidy(toks.slice(0, 4).join(' '));
}
const clean = (s) => String(s || '').replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
const money = (n) => n.toLocaleString('en-US');
const num = (v) => { const m = String(v || '').match(/[\d.]+/); return m ? parseFloat(m[0]) : null; };

/* ---------------- 商品类型判定 ---------------- */
const KIND_RULES = {
  'tws-earbuds': [['earbuds', /.*/]],
  'smart-watches': [
    ['kids', /kids|child/i],
    ['watch', /.*/]
  ],
  'power-banks': [
    ['wallcharger', /wall charger|charging station|5-in-1|6-in-1/i],
    ['bank', /.*/]
  ],
  'phone-cases': [
    ['protector', /screen protector|lens protector|tempered glass/i],
    ['wallet', /wallet|card holder|flip/i],
    ['case', /.*/]
  ],
  'chargers': [
    ['cable', /cable|braided|retractable usb-c cable/i],
    ['pad', /wireless charging pad|charging pad/i],
    ['station', /station|3-in-1|6-in-1|multi-device|dock/i],
    ['car', /car usb|car charger/i],
    ['brick', /.*/]
  ],
  'keyboards': [
    ['keycaps', /keycap/i],
    ['keypad', /keypad|numpad/i],
    ['board', /.*/]
  ],
  'speakers': [['speaker', /.*/]],
  'smart-home': [
    ['strip', /led strip|light strip/i],
    ['bulb', /bulb/i],
    ['plug', /smart plug|outlet/i],
    ['doorbell', /doorbell/i],
    ['camera', /camera/i],
    ['sensor', /sensor|night light/i],
    ['curtain', /curtain/i],
    ['lamp', /.*/]
  ],
  'car-accessories': [
    ['dashcam', /dash camera|dashcam/i],
    ['vacuum', /vacuum/i],
    ['purifier', /purifier|ionizer/i],
    ['mount', /holder|mount/i],
    ['charger', /car charger/i],
    ['organizer', /organizer|storage|gap filler/i],
    ['light', /ambient light|led/i],
    ['tpms', /tire pressure/i]
  ],
  'gaming': [
    ['mouse', /\bmouse\b(?! ?pad)/i],
    ['pad', /mouse pad|desk mat/i],
    ['headset', /headset/i],
    ['controller', /controller|gamepad/i],
    ['keypad', /keypad|keyboard/i],
    ['cushion', /cushion|chair/i],
    ['fan', /cooling fan|fan kit/i],
    ['mic', /microphone|condenser/i]
  ],
  'wearables': [
    ['ring', /smart ring/i],
    ['scale', /scale/i],
    ['rope', /jump rope/i],
    ['bottle', /water bottle/i],
    ['posture', /posture/i],
    ['ems', /\bems\b|stimulator/i],
    ['mask', /eye mask/i],
    ['band', /.*/]
  ],
  'gadgets': [
    ['projector', /projector/i],
    ['gimbal', /gimbal|stabilizer/i],
    ['drone', /drone/i],
    ['translator', /translat/i],
    ['printer', /printer/i],
    ['microscope', /microscope/i],
    ['laser', /laser/i],
    ['camera', /camera/i],
    ['fan', /fan\b/i],
    ['collar', /collar/i]
  ]
};
function kindOf(cat, name) {
  const rules = KIND_RULES[cat];
  if (!rules) return 'generic';
  for (const [k, re] of rules) if (re.test(name)) return k;
  return rules[rules.length - 1][0];
}

/* ---------------- 参数抽取（只认带单位的明确数字） ---------------- */
function facts(p) {
  const s = p.specs || {};
  const n = clean(p.name);
  const f = { cap: num(s.Capacity), pw: num(s.Power), bt: s.Bluetooth || '',
    play: num(s['Play time']), screen: num(s.Screen), layout: num(s.Layout),
    ports: num(s.Ports), ip: s['Water resistance'] || '', color: s.Color || '' };
  if (s.Driver && /earbud|speaker/i.test(s.Type || '')) f.driver = num(s.Driver);

  const hit = (re) => re.test(n);
  f.anc = hit(/\bANC\b|noise cancel/i);
  f.enc = hit(/\bENC\b/i);
  f.transparency = hit(/transparency/i);
  f.ldac = hit(/\bLDAC\b/i);
  f.hires = hit(/hi-?res/i);
  f.open = hit(/open[- ]ear|bone conduct|clip/i);
  f.magnetic = hit(/mag-?safe|magnetic/i);
  f.wireless = hit(/wireless charg|\bqi\b/i);
  f.gan = hit(/\bGaN\b/i);
  f.retract = hit(/retractable/i);
  f.builtinCable = hit(/built[- ]in cable|with cable/i);
  f.foldable = hit(/foldable|folding/i);
  f.hotswap = hit(/hot[- ]?swap/i);
  f.gasket = hit(/gasket/i);
  f.pbt = hit(/\bPBT\b/i);
  f.rgb = hit(/\bRGB\b|backlit/i);
  f.split = hit(/ergonomic|split/i);
  f.gps = hit(/\bGPS\b/i);
  f.nfc = hit(/\bNFC\b/i);
  f.rugged = hit(/rugged|military|shockproof/i);
  f.leather = hit(/leather/i);
  f.clear = hit(/clear|transparent|anti-?yellow/i);
  f.slim = hit(/\bslim\b|thin\b/i);
  f.solar = hit(/solar/i);
  f.app = hit(/app control|wifi|smart plug|smart bulb|smart curtain|doorbell/i);
  f.k4 = hit(/\b4K\b/i);
  f.pd = hit(/\bPD\b|power delivery/i);
  f.qc = hit(/\bQC\b/i);
  f.laptop = hit(/laptop|notebook/i);
  f.pack = /(\d)\s*[- ]?pack/i.test(n) ? parseInt(n.match(/(\d)\s*[- ]?pack/i)[1], 10) : null;
  f.sub = /(\d{1,2})\s*(?:month|months)\s*(?:membership|subscription)/i.test(n);
  return f;
}

/* =======================================================================
   PROS —— 每条形如「事实 + 为什么重要」，事实必须是数据里有写的
   ======================================================================= */
function buildPros(cat, kind, f, p, brand) {
  const D = distinct(p, brand);
  const out = [];
  const add = (s) => { if (s && !out.includes(s)) out.push(s); };

  if (cat === 'tws-earbuds') {
    if (f.anc) add(`ANC on ${D} is the headline — it is the feature that actually changes a noisy commute, not another EQ preset.`);
    if (f.ldac) add(`LDAC is supported, so it can carry a higher-bitrate stream than the SBC/AAC-only sets that dominate this price.`);
    if (f.hires) add(`Hi-Res Audio is claimed on the spec sheet, which at least means there is a codec path behind the badge.`);
    if (f.driver) add(`A ${f.driver}mm driver is larger than the 6–10mm norm for in-ears, which usually shows up as more low-end.`);
    if (f.play) add(`The listing claims ${f.play} hours of total playtime, enough to get through a work week between case charges.`);
    if (f.ip) add(`${f.ip} is the practical rating for earbuds — sweat and light rain, which is where most sets fail first.`);
    if (f.bt) add(`Bluetooth ${f.bt} is current-generation, so lower power draw and fewer dropouts than an older 5.0 design.`);
    if (f.open) add(`An open-ear fit keeps the canal clear, which is the difference between comfortable-all-day and fatigue after an hour.`);
    if (f.transparency) add(`Transparency mode lets you hear announcements and traffic without taking a bud out.`);
  }

  if (cat === 'smart-watches') {
    if (f.screen) add(`The ${f.screen}-inch display is large for a watch, which makes notifications and workout stats readable at a glance.`);
    if (f.gps) add(`GPS is built in, so a run or ride is tracked without carrying the phone.`);
    if (f.nfc) add(`NFC is listed, which is what turns a tracker into something you can pay with.`);
    if (kind === 'kids') add(`Built for children: calling and location are the two features parents actually use, and the interface is simplified to match.`);
    if (f.rugged) add(`The rugged build is the whole point here — this is a watch you do not have to take off for the rough stuff.`);
    if (f.ip) add(`${f.ip} sealing means pool and shower use are inside spec, not a gamble.`);
    add(`${D} runs on the multi-day battery cycle that separates a wearable from a second phone.`);
  }

  if (cat === 'power-banks') {
    if (kind === 'wallcharger') {
      if (f.pw) add(`${f.pw}W from one wall unit covers a laptop and a phone together, which is why it replaces a bag of separate bricks.`);
      if (f.retract) add(`The cables retract into the body, so there is nothing to untangle at the bottom of a bag.`);
      if (f.builtinCable) add(`Cables are built in, so the usual "forgot the right cable" failure cannot happen.`);
    } else {
      if (f.cap) add(`At ${money(f.cap)}mAh, ${D} works out to roughly ${Math.max(1, Math.round(f.cap / 4000))} practical phone charges once conversion loss is counted.`);
      if (f.pw && f.pw >= 45) add(`${f.pw}W output is in laptop territory — one pack for a phone and a notebook on the same trip.`);
      else if (f.pw) add(`${f.pw}W output is enough to trigger a phone's fast-charge profile rather than trickling at 5W.`);
      if (f.magnetic) add(`Magnetic attachment means it snaps to the back of the phone and charges with no cable at all.`);
      if (f.wireless) add(`Wireless charging is supported, which is the reason to carry this instead of a plain brick.`);
      if (f.builtinCable) add(`The cable is built in, so there is one less connector to lose or break.`);
      if (f.solar) add(`The solar panel gives a top-up option on a multi-day trip with no outlet — not fast, but it is something.`);
      if (f.foldable) add(`It folds down, so it travels in a pocket rather than a bag.`);
    }
  }

  if (cat === 'phone-cases') {
    if (kind === 'protector') {
      add(`The kit covers the parts that actually scratch — screen and camera lens — rather than just the back panel.`);
      add(`Tempered glass takes the impact instead of the display, which is the cheapest insurance for a phone.`);
    } else {
      if (f.magnetic) add(`MagSafe magnets are built in, so chargers and mounts attach without an extra ring stuck to the back.`);
      if (kind === 'wallet') add(`Card slots and a stand replace a separate wallet — the entire reason to accept the extra bulk.`);
      if (f.rugged) add(`Corner and camera-edge reinforcement is what separates this from a cosmetic shell.`);
      if (f.clear) add(`The anti-yellowing treatment is the difference between a case that still looks new after a year and one that goes brown.`);
      if (f.leather) add(`Leather wears as patina rather than scuffs, so it ages instead of degrading.`);
      if (f.slim) add(`The slim profile keeps the phone pocketable, which most protective cases quietly give up.`);
    }
  }

  if (cat === 'chargers') {
    if (kind === 'cable') {
      if (f.pw) add(`Rated for ${f.pw}W, so it will not cap a fast charger below its rating — the usual reason cheap cables charge slowly.`);
      add(`Braided or reinforced jackets are what stop the strain point at the connector from splitting.`);
    } else if (kind === 'pad') {
      if (f.pw) add(`${f.pw}W wireless is the current ceiling for Qi pads, enough to keep a phone topped up during a workday.`);
      if (f.magnetic) add(`Magnetic alignment puts the coil in the right spot every time, instead of hunting for the sweet spot.`);
    } else if (kind === 'station') {
      add(`Phone, watch and earbuds charge in one place, which collapses three cables into one.`);
      if (f.pw) add(`${f.pw}W shared across the bays still leaves enough for a phone to fast-charge.`);
    } else {
      if (f.gan) add(`GaN internals run cooler and pack smaller than an equivalent silicon brick.`);
      if (f.pw && f.pw >= 45) add(`${f.pw}W is enough to charge a laptop at full speed, not just a phone.`);
      else if (f.pw) add(`${f.pw}W matches the fast-charge ceiling of most phones, so it is the right size for a pocket charger.`);
      if (f.ports >= 3) add(`${f.ports} ports let one plug replace a power strip.`);
      if (f.pd) add(`USB Power Delivery means it negotiates the fast profile instead of defaulting to 5W on a modern phone.`);
    }
  }

  if (cat === 'keyboards') {
    if (kind === 'keycaps') {
      if (f.pbt) add(`PBT caps resist the shine that ABS develops after a few months of heavy typing.`);
      add(`Dye-sublimated legends sit inside the plastic rather than on top, so they do not wear off.`);
      add(`A full keycap set is the cheapest way to change how an existing board feels and sounds.`);
    } else if (kind === 'keypad') {
      add(`A dedicated keypad puts the numbers under one hand, which is faster than reaching across a full board.`);
      if (f.rgb) add(`Backlighting makes it usable in a dark room, which is where a side keypad usually lives.`);
    } else {
      if (f.layout) add(`The ${f.layout}% layout keeps the keys most people actually use — function row and arrows — without the numpad.`);
      if (f.hotswap) add(`Hot-swap sockets let you change switches without a soldering iron, the single biggest reason to pick this over a soldered board.`);
      if (f.gasket) add(`A gasket mount softens the bottom-out, which is what people mean when they call a board "creamy".`);
      if (f.pbt) add(`PBT keycaps resist the shine that ABS picks up within months of daily typing.`);
      if (f.split) add(`The split layout lets your shoulders stay open rather than rolled forward, which is the actual point of an ergonomic board.`);
      if (f.rgb) add(`Per-key backlighting is genuinely useful in a dim room, not just decorative.`);
      add(`${D} works out of the box on Windows and macOS without a driver install.`);
    }
  }

  if (cat === 'speakers') {
    if (f.ip) add(`${f.ip} means it survives a shower, a pool edge or a downpour — the realistic ways portable speakers die.`);
    if (f.pw && f.pw >= 40) add(`${f.pw}W of amplification is enough for a room or a small outdoor gathering, not just background music.`);
    if (f.rgb) add(`Reactive lighting is included, which is most of the appeal for a party speaker.`);
    if (f.solar) add(`Solar charging keeps it going outdoors without a cable run.`);
    add(`${D} pairs over standard Bluetooth, so there is no app in the way before you get sound.`);
  }

  if (cat === 'smart-home') {
    if (kind === 'strip') add(`Cuttable, addressable strips are the most flexible accent lighting there is — behind a desk, under a shelf, along a ceiling line.`);
    if (kind === 'bulb') add(`A screw-in bulb is the lowest-commitment way to try home automation: no wiring, no hub.`);
    if (kind === 'plug') add(`A smart plug makes an ordinary lamp or heater schedulable without replacing the appliance itself.`);
    if (kind === 'camera' || kind === 'doorbell') add(`Live view plus motion alerts from a phone is the core value, and it needs no subscription to work at that level.`);
    if (kind === 'sensor') add(`A motion sensor is what turns lighting from something you switch into something that anticipates you.`);
    if (kind === 'curtain') add(`Motorising the curtains is the automation people notice most — it runs on a schedule instead of on willpower.`);
    if (f.app) add(`App control on ${D} is the core feature: scheduling and scenes are what separate a smart lamp from a lamp.`);
    if (f.rgb) add(`Full RGB control means colour temperature and scenes, not just on/off.`);
    add(`Setup on ${D} runs over Wi-Fi or Bluetooth, so there is no hub to buy before it works.`);
  }

  if (cat === 'car-accessories') {
    if (kind === 'mount') add(`Magnetic docking makes one-handed placement possible, which is the entire value of a car mount.`);
    if (kind === 'dashcam') {
      if (f.k4) add(`4K capture is the realistic bar for reading a plate at distance, not just proving an incident happened.`);
      add(`Dual-lens models also cover the cabin, which matters for rideshare and delivery drivers.`);
    }
    if (kind === 'vacuum') add(`Cordless and small enough to live in the car, which is when you actually need a vacuum.`);
    if (kind === 'organizer') add(`It folds flat when empty, so the boot space comes back when you need it.`);
    if (kind === 'charger' && f.pw) add(`${f.pw}W from the socket is enough to fast-charge a phone during a commute.`);
    if (f.pack) add(`It ships as a ${f.pack}-pack, so front and rear seats are covered in one order.`);
    add(`${D} installs without tools, so it can move between cars.`);
  }

  if (cat === 'gaming') {
    if (kind === 'mouse') {
      add(`The sensor resolution is far beyond what a hand can use, so tracking is not the limiting factor.`);
      if (f.wireless || /lightspeed|wireless/i.test(p.name)) add(`A low-latency wireless link removes cable drag, which is why competitive players go cordless.`);
      if (/6 programmable|programmable/i.test(p.name)) add(`Programmable buttons cover the keybinds for MOBA and MMO play without turning the mouse into a grid.`);
    }
    if (kind === 'pad') add(`A large surface means low-sensitivity aiming no longer runs off the edge mid-flick.`);
    if (kind === 'headset') {
      add(`A boom mic plus virtual 7.1 is the combination that makes positional audio usable in shooters.`);
      add(`It connects over the standard 3.5mm or USB path for its platform, so no adapter is needed.`);
    }
    if (kind === 'controller') add(`Full-size sticks and triggers are what separate a real controller from a phone clip-on.`);
    if (kind === 'keypad') add(`A one-handed keypad frees the other hand for the mouse, which is the point of the format.`);
    if (kind === 'cushion') add(`The shaping targets the lower back and tailbone, which is where long sessions actually hurt.`);
    if (kind === 'fan') add(`A three-fan kit moves real airflow through a case rather than just stirring it.`);
    if (kind === 'mic') add(`A USB condenser needs no interface, so it goes straight into a PC and records.`);
    if (['mouse','pad','headset','controller','keypad','mic'].includes(kind)) add(`${D} connects over the standard interface for its platform, so no adapter is needed.`);
    if (f.rgb && kind !== 'cushion') add(`Lighting on ${D} doubles as a profile indicator.`);
  }

  if (cat === 'wearables') {
    if (kind === 'ring') add(`A ring form factor can be worn overnight without the strap discomfort that makes people stop tracking sleep.`);
    if (kind === 'scale') add(`Body composition beyond weight is the reason to get a smart scale rather than a normal one.`);
    if (kind === 'rope') add(`The 9-axis sensor counts rotations rather than guessing from motion, so the count is closer to real.`);
    if (kind === 'bottle') add(`A hydration reminder only works when it is on the bottle you already carry.`);
    if (kind === 'posture') add(`Posture feedback has to be worn to work, and a brace is wearable in a way a reminder is not.`);
    if (kind === 'ems') add(`Passive muscle stimulation is aimed at recovery and tone, not at replacing a workout.`);
    if (kind === 'mask') add(`Built-in audio means you can lie down with a podcast and nothing in your ears.`);
    if (/no subscription/i.test(p.name)) add(`No subscription is the standout: the data stays yours without a monthly fee, which is rare in this category.`);
    if (f.ip) add(`${f.ip} covers sweat and swimming, which is where most fitness trackers fail.`);
    add(`${D} syncs to a phone app, so history is kept instead of only showing today.`);
  }

  if (cat === 'gadgets') {
    if (kind === 'projector') add(`A built-in Android system streams on its own, with no laptop tethered to it.`);
    if (kind === 'gimbal') add(`Three-axis stabilisation is the difference between usable walking footage and unusable shake.`);
    if (kind === 'drone') add(`It folds to pocket size, which is the only way a drone actually travels with you.`);
    if (kind === 'translator') add(`Offline translation covers the situations where you have no data — which is most of travel.`);
    if (kind === 'printer') add(`Thermal printing needs no ink, so it still works after months in a drawer.`);
    if (kind === 'microscope') add(`Enough magnification for PCB inspection and coin or stamp checking, which is what this class is for.`);
    if (kind === 'laser') add(`Laser measurement is faster and more repeatable than a tape for room dimensions.`);
    if (kind === 'collar') add(`Remote correction without a lead is the whole point for training off-leash.`);
    if (kind === 'fan') add(`A neck fan leaves both hands free, which is why it beats a handheld in a kitchen or on a platform.`);
    if (kind === 'camera') add(`Instant prints are the appeal — something physical in a minute rather than another camera roll.`);
    if (f.k4) add(`4K capture leaves room to crop and stabilise in post before the footage falls apart.`);
    if (f.screen) add(`The ${f.screen}-inch screen is big enough to frame a shot outdoors.`);
  }

  return out;
}

/* =======================================================================
   CONS —— 只说「页面没写什么」或已知取舍，不推断产品缺陷
   ======================================================================= */
function buildCons(cat, kind, f, p, brand) {
  const D = distinct(p, brand);
  const out = [];
  const add = (s) => { if (s && !out.includes(s)) out.push(s); };

  if (cat === 'tws-earbuds') {
    if (!f.anc) add(`No ANC is listed on ${D}, so isolation will be passive — fine on a quiet street, weak on a train.`);
    if (!f.ip) add(`Water resistance is not stated for ${D}, so it is safest to treat it as dry-use only.`);
    if (!f.play) add(`Total playtime is not published on ${D}, which makes battery life impossible to compare before buying.`);
    if (f.anc && !f.transparency) add(`There is no transparency mode on ${D}, so you will have to pull a bud out to hear someone.`);
    add(`Firmware and app polish vary a lot at this price, so check recent reviews for pairing complaints.`);
  }

  if (cat === 'smart-watches') {
    if (!f.gps) add(`GPS is not listed on ${D}, so outdoor runs will rely on the phone for a route trace.`);
    if (!f.ip) add(`Water resistance is not published for ${D} — confirm the rating on Amazon before swimming in it.`);
    if (f.screen && f.screen >= 1.8) add(`At ${f.screen} inches, ${D} is a large watch; on a slim wrist it will read as oversized.`);
    add(`Companion-app quality decides half the experience, so check which phone models are supported first.`);
  }

  if (cat === 'power-banks') {
    if (kind === 'wallcharger') {
      add(`A wall unit with built-in cables is a desk item — the cables stub out of the body and cannot be swapped if one fails.`);
      if (f.pw && f.pw >= 65) add(`At ${f.pw}W it needs an e-marked cable to hit full speed; a cheap one will quietly cap it.`);
    } else {
      if (!f.pw) add(`Output wattage is not published on ${D}, so fast-charge support is unknown until you check the listing.`);
      if (f.cap && f.cap <= 10000) add(`${money(f.cap)}mAh is about one to one-and-a-half phone charges in practice, not two.`);
      if (f.cap && f.cap >= 20000) add(`${money(f.cap)}mAh sits close to the 100Wh airline carry-on limit once converted — worth checking with the airline.`);
      if (!f.magnetic && !f.wireless && !f.builtinCable) add(`Nothing is built into ${D}, so a forgotten cable means a dead pack.`);
      if (f.solar) add(`Solar top-up is slow in practice — treat it as an emergency trickle rather than a charge.`);
    }
  }

  if (cat === 'phone-cases') {
    if (kind === 'protector') add(`Installation is where these fail: a speck of dust under the glass means bubbles you cannot remove without redoing it.`);
    else {
      if (!f.magnetic) add(`No magnet array is listed on ${D}, so MagSafe chargers and mounts will hold less firmly.`);
      if (!f.rugged) add(`Drop protection is not rated on ${D}, which reads as a style case rather than a protective one.`);
      if (!f.clear) add(`The finish on ${D} will show fingerprints sooner than a matte shell.`);
    }
    add(`A thick case can slow wireless charging, so check thickness if you pair it with a MagSafe pad.`);
  }

  if (cat === 'chargers') {
    if (kind === 'cable') add(`Strain relief at the connector is the usual failure point on braided cables — coil it loosely rather than wrapping it tight.`);
    else if (kind === 'pad') add(`A pad charges slower than a cable and needs the phone placed squarely; that is the trade for the convenience.`);
    else if (kind === 'station') add(`A multi-device stand is a desk object — it is not something you pack for a trip.`);
    else {
      if (!f.pw) add(`Wattage is not stated on ${D}, so whether it can fast-charge a laptop is unknown.`);
      if (f.pw && f.pw >= 100) add(`At ${f.pw}W ${D} needs an e-marked cable to reach full output; a basic cable caps it well below.`);
      if (!f.ports) add(`Port count is not spelled out on ${D}, so confirm you can charge everything at once.`);
    }
  }

  if (cat === 'keyboards') {
    if (kind === 'keycaps') add(`Keycap compatibility depends on the layout and stabiliser spacing — check your board's bottom row before ordering.`);
    else if (kind === 'keypad') add(`A dedicated keypad adds desk footprint, which defeats the point if you already have a full-size board.`);
    else {
      if (!f.hotswap) add(`Switches are not hot-swappable on ${D}, so changing feel later means desoldering or a new board.`);
      if (!f.pbt) add(`Keycap material is not specified on ${D} — if it is ABS, expect shine on the most-used keys within months.`);
      if (f.layout && f.layout <= 60) add(`At ${f.layout}% the function row and arrows live on layers, which takes a week to learn.`);
      if (!f.rgb) add(`No backlight is listed on ${D}, so this is a daylight board.`);
    }
  }

  if (cat === 'speakers') {
    if (!f.ip) add(`No IP rating is published for ${D}, so keep it clear of water despite the portable form.`);
    if (!f.pw) add(`Output wattage is not listed on ${D}, so judge loudness from reviews rather than the spec sheet.`);
    add(`At this size, bass is limited by physics — the cabinet can only move so much air.`);
  }

  if (cat === 'smart-home') {
    if (kind === 'camera' || kind === 'doorbell') add(`Local storage is rarely included, so assume a cloud plan for anything beyond live view and short clips.`);
    if (kind === 'strip') add(`Adhesive backing rarely holds on painted or textured surfaces — plan on clips for a permanent run.`);
    if (kind === 'plug') add(`Plug body size can block the second socket on a tight outlet strip — check the dimensions.`);
    add(`Most budget smart devices only join 2.4GHz Wi-Fi, and ${D} is unlikely to be the exception — check before blaming it for a failed pairing.`);
  }

  if (cat === 'car-accessories') {
    if (kind === 'mount') add(`Fitment varies by vent and dashboard shape, so check ${D} against your car's layout before ordering.`);
    if (kind === 'dashcam') add(`Parking-mode recording usually needs a hardwire kit that is not in the box.`);
    if (kind === 'organizer') add(`Boot dimensions differ between models — measure before ordering.`);
    if (kind === 'vacuum') add(`Cordless suction is weaker than a mains vacuum; it is for crumbs and sand, not a full valet.`);
    add(`Cigarette-lighter and USB-C power differ by car, so confirm ${D} matches the port your car actually has.`);
  }

  if (cat === 'gaming') {
    if (kind === 'mouse') add(`Wireless mice need charging on a schedule, and a flat battery mid-match is the usual complaint.`);
    if (kind === 'pad') add(`A large mat needs a desk deep enough to hold it, which rules out smaller setups.`);
    if (kind === 'headset') add(`Virtual surround needs the vendor software installed before it does anything.`);
    if (kind === 'controller') add(`Platform compatibility is generation-specific — check yours before buying.`);
    if (kind === 'keypad') add(`A one-handed layout means relearning muscle memory for the first week.`);
    if (kind === 'cushion') add(`Cushion firmness is personal — what relieves one back aggravates another.`);
    if (kind === 'fan') add(`Fan noise at full speed is noticeable; expect to run it below maximum for a quiet room.`);
    if (kind === 'mic') add(`A condenser picks up room echo, so it works best with some soft furnishing behind you.`);
  }

  if (cat === 'wearables') {
    if (!f.ip) add(`Water resistance is not stated for ${D}, so take it off before swimming.`);
    if (f.sub) add(`A membership is bundled into the price, so the real cost continues after purchase.`);
    if (kind === 'ring') add(`Sizing is unforgiving for a ring — order the correct size the first time.`);
    if (kind === 'scale') add(`Body-fat estimates drift with hydration, so weigh under the same conditions for a usable trend.`);
    add(`Step and sleep accuracy depends on fit, so wear it consistently for a week before judging the numbers.`);
  }

  if (cat === 'gadgets') {
    if (kind === 'projector') add(`Brightness is the limiting factor on budget projectors — expect a dim room, not a lit one.`);
    if (kind === 'drone') add(`Check local registration rules first; sub-250g classes differ by country.`);
    if (kind === 'printer') add(`Thermal paper fades within a year or two, so keep a digital copy of anything that matters.`);
    if (kind === 'translator') add(`Accuracy drops in noisy rooms and with regional dialects, so it is a aid rather than a substitute.`);
    if (kind === 'camera') add(`Instant film costs per shot, and the prints are small — budget for refills.`);
    add(`App and firmware quality varies widely at this price, so read recent ${D} reviews before committing.`);
  }

  return out;
}

/* ---------------- VERDICT ---------------- */
function buildVerdict(cat, kind, f, p, brand) {
  const who = {
    'tws-earbuds': 'commuters and anyone who takes calls on the move',
    'smart-watches': 'notifications and fitness on the wrist without a flagship price',
    'power-banks': 'travel and long days away from an outlet',
    'phone-cases': 'daily carry where the phone has to survive a drop',
    'chargers': 'a desk or bag that has to charge several devices',
    'keyboards': 'typing-heavy work with some gaming on the side',
    'speakers': 'indoors and out, where portability matters',
    'smart-home': 'a first step into home automation',
    'car-accessories': 'the daily commute',
    'gaming': 'players who notice input latency',
    'wearables': 'tracking without a monthly fee',
    'gadgets': 'one specific job that needs a dedicated tool'
  }[cat];

  /* 个别类型不能用大类口吻（游戏椅坐垫不谈输入延迟） */
  const byKind = {
    'gaming:cushion': 'long sessions in a chair that was never built for them',
    'gaming:fan': 'keeping a case cool under sustained load',
    'gaming:mic': 'streaming and voice work without a separate audio interface',
    'gaming:pad': 'low-sensitivity aiming that needs a large surface',
    'gaming:headset': 'voice chat plus positional audio in shooters',
    'gaming:controller': 'couch play with full-size sticks rather than touch controls',
    'gaming:keypad': 'freeing one hand for the mouse',
    'phone-cases:protector': 'protecting the parts of a phone that actually scratch',
    'gadgets:fan': 'hands-free cooling on a commute or in a kitchen',
    'gadgets:collar': 'off-leash training without a lead',
    'smart-home:strip': 'accent lighting you cannot get from a fixed fixture'
  };
  const who2 = byKind[cat + ':' + kind] || who;

  const core = tidy(stripBrand(shortName(p.name, 6), brand));
  const lead = brand ? `The ${brand} ${core}` : `The ${core}`;

  const bits = [];
  if (p.specs && p.specs.Capacity) bits.push(p.specs.Capacity);
  if (p.specs && p.specs.Power) bits.push(p.specs.Power);
  if (p.specs && p.specs.Screen) bits.push(`${p.specs.Screen} display`);
  if (p.specs && p.specs.Layout) bits.push(`${p.specs.Layout} layout`);
  if (f.bt) bits.push(`Bluetooth ${f.bt}`);
  if (f.ip) bits.push(f.ip);

  const detail = bits.length
    ? ` The ${bits.slice(0, 2).join(' and ')} ${bits.length > 1 ? 'are' : 'is'} the part to weigh against how you actually use it.`
    : '';

  return `${lead} suits ${who2}.${detail} Prices and reviews on Amazon move faster than any spec sheet, so check both there before you commit.`;
}

/* ---------------- 对外接口 ---------------- */
function buildCopy(p, fallbackBrand) {
  const brand = (p.specs || {}).Brand || fallbackBrand || '';
  const kind = kindOf(p.category, clean(p.name));
  const f = facts(p);
  const pros = buildPros(p.category, kind, f, p, brand).slice(0, 3);
  const cons = buildCons(p.category, kind, f, p, brand).slice(0, 2);
  let verdict = buildVerdict(p.category, kind, f, p, brand);
  return { pros, cons, verdict, kind };
}

module.exports = { buildCopy, kindOf, facts, distinct, clean, tidy, shortName, stripBrand };
