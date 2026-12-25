'use strict';

// Each original has its own place in the sequence, including both ends of a comparison.
function paired(left, right, labels, split = 50) {
  const pair = { left, right, labels, split, sunset: right.sunset };
  left.pair = right.pair = pair;
  return [left, right];
}

// A single daytime photograph can be compared both with sunset and with
// another design option. Give each photograph only one thumbnail.
function withSunset(day, id, key, option) {
  const {name, w, h} = day;
  const sunset = { id, ext: 'webp', name, w, h, sunset: true };
  if (!option) {
    day.compareKey = key;
    return paired(day, sunset, ['День', 'Закат']);
  }
  const {other, labels, split, label} = option;
  other.compareKey = day.compareKey;
  paired(day, other, labels, split);
  day.compareKey = key;
  paired(day, sunset, ['День', 'Закат']);
  day.pair.switchTo = { label, view: other };
  other.pair.switchTo = { label: 'Закат', view: day };
  return [day, other, sunset];
}

// An extra shot with different framing can be opened from the same
// thumbnail, while only the two matching views participate in the slider.
function withDetail(left, right, labels, detail, label) {
  paired(left, right, labels);
  left.pair.detail = {view:detail, label};
  detail.parent = left;
  return [left, right, detail];
}

const rooms = [
  { name: "Кухня-гостиная", folder: "kitchen-living", views: [
    ...paired(
      {"id":"01","ext":"jpg","name":"Вид из кухни на гостиную","w":1600,"h":2000,"compareKey":"from-kitchen"},
      {"id":"36","ext":"avif","name":"Вид из кухни на гостиную","w":3200,"h":4000,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"02","ext":"webp","name":"Гостиная со стороны столовой","w":1600,"h":2000,"compareKey":"living"},
      {"id":"25","ext":"avif","name":"Гостиная со стороны столовой","w":1122,"h":1402,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"03","ext":"webp","name":"Диван и журнальный столик","w":1062,"h":1482,"compareKey":"sofa"},
      {"id":"20","ext":"webp","name":"Диван и журнальный столик","w":1042,"h":1509,"sunset":true,"asset":"kitchen-living/20-original","aligned":"kitchen-living/20"},
      ["День","Закат"], 39
    ),
    ...paired(
      {"id":"21","ext":"webp","name":"Картина над диваном","w":1122,"h":1402,"compareKey":"art"},
      {"id":"22","ext":"webp","name":"Картина над диваном","w":1122,"h":1402,"sunset":true,"asset":"kitchen-living/22-original","aligned":"kitchen-living/22"},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"04","ext":"jpg","name":"Раздвинутые экраны","w":2000,"h":1600,"compareKey":"screens"},
      {"id":"34","ext":"avif","name":"Раздвинутые экраны","w":4000,"h":3200,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"05","ext":"jpg","name":"Закрытые экраны","w":2000,"h":1600,"compareKey":"screens-closed"},
      {"id":"35","ext":"avif","name":"Закрытые экраны","w":4000,"h":3200,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"30","ext":"webp","name":"Вид от дивана на обеденный стол","w":4000,"h":3200,"compareKey":"dining"},
      {"id":"31","ext":"webp","name":"Вид от дивана на обеденный стол","w":4000,"h":3200,"sunset":true},
      ["День","Закат"], 32
    ),
    ...paired(
      {"id":"28","ext":"webp","name":"Стена с открытой нишей","w":3200,"h":4000,"compareKey":"media"},
      {"id":"29","ext":"webp","name":"Стена с открытой нишей","w":3200,"h":4000,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"32","ext":"webp","name":"Стена с закрытой нишей","w":3200,"h":4000,"compareKey":"panels"},
      {"id":"33","ext":"webp","name":"Стена с закрытой нишей","w":3200,"h":4000,"sunset":true},
      ["День","Закат"]
    ),
    {"id":"06","ext":"webp","name":"Гостиная и столовая","w":2000,"h":1600,"sunset":true},
    ...paired(
      {"id":"37","ext":"webp","name":"Стол у дивана","w":1086,"h":1448,"compareKey":"table"},
      {"id":"07","ext":"webp","name":"Стол у дивана","w":1086,"h":1448,"sunset":true},
      ["День","Закат"]
    ),
    {"id":"08","ext":"webp","name":"Столовая","w":1600,"h":2000},
    ...paired(
      {"id":"11","ext":"webp","name":"Вид в коридор, тёмный фасад","w":1122,"h":1402,"compareKey":"hall"},
      {"id":"12","ext":"webp","name":"Вид в коридор, светлый фасад","w":1122,"h":1402},
      ["Тёмный","Светлый"], 11
    ),
    {"id":"13","ext":"jpg","name":"Встроенная техника","w":1600,"h":2000},
    ...paired(
      {"id":"14","ext":"jpg","name":"Кухня, тёмный фасад","w":1600,"h":2000,"compareKey":"kitchen"},
      {"id":"15","ext":"webp","name":"Кухня, светлый фасад","w":1122,"h":1402},
      ["Тёмный","Светлый"]
    ),
    {"id":"16","ext":"jpg","name":"Варочная панель со стороны столовой","w":1600,"h":2000},
    ...paired(
      {"id":"17","ext":"jpg","name":"Полка у мойки, свет вниз","w":1600,"h":2000,"compareKey":"shelf"},
      {"id":"18","ext":"webp","name":"Полка у мойки, свет вверх и вниз","w":1600,"h":2000},
      ["Вниз","Вверх и вниз"]
    ),
    {"id":"19","ext":"jpg","name":"Мойка крупным планом","w":1600,"h":2000}
  ] },
  { name: "Гостевой санузел", folder: "guest-bath", views: [
    ...paired(
      {"id":"01","ext":"webp","name":"Общий вид со стороны душевой","w":1402,"h":1122,"compareKey":"light-1"},
      {"id":"02","ext":"jpg","name":"Общий вид со стороны душевой","w":2000,"h":1600},
      ["Светлее","Темнее"]
    ),
    ...paired(
      {"id":"03","ext":"webp","name":"Вид в сторону двери","w":1122,"h":1402,"compareKey":"light-2"},
      {"id":"04","ext":"jpg","name":"Вид в сторону двери","w":1600,"h":2000},
      ["Светлее","Темнее"]
    ),
    ...paired(
      {"id":"05","ext":"webp","name":"Тумба и зеркало","w":1122,"h":1402,"compareKey":"light-3"},
      {"id":"06","ext":"jpg","name":"Тумба и зеркало","w":1600,"h":2000},
      ["Светлее","Темнее"]
    ),
    ...paired(
      {"id":"07","ext":"webp","name":"Душевая и постирочная","w":1121,"h":1403,"compareKey":"light-4"},
      {"id":"08","ext":"jpg","name":"Душевая и постирочная","w":1600,"h":2000},
      ["Светлее","Темнее"]
    ),
    ...paired(
      {"id":"09","ext":"webp","name":"Душевая и жалюзийные двери","w":1122,"h":1402,"compareKey":"light-5"},
      {"id":"10","ext":"jpg","name":"Душевая и жалюзийные двери","w":1600,"h":2000},
      ["Светлее","Темнее"]
    ),
    ...paired(
      {"id":"11","ext":"webp","name":"Вид от входа","w":1121,"h":1403,"compareKey":"light-6"},
      {"id":"12","ext":"jpg","name":"Вид от входа","w":1600,"h":2000},
      ["Светлее","Темнее"]
    )
  ] },
  { name: "Мастер-спальня", folder: "bedroom", views: [
    ...paired(
      {"id":"09","ext":"webp","name":"Кровать, вид спереди","w":4000,"h":3200,"compareKey":"front"},
      {"id":"10","ext":"webp","name":"Кровать, вид спереди","w":4000,"h":3200,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"11","ext":"webp","name":"Спальня у окна","w":3200,"h":4000,"compareKey":"window"},
      {"id":"12","ext":"webp","name":"Спальня у окна","w":3200,"h":4000,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"13","ext":"webp","name":"Изголовье и прикроватный свет","w":3200,"h":4000,"compareKey":"bed-detail"},
      {"id":"14","ext":"webp","name":"Изголовье и прикроватный свет","w":3200,"h":4000,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"19","ext":"jpg","name":"Изголовье и прикроватный столик","w":1229,"h":1536,"compareKey":"headboard-closeup"},
      {"id":"20","ext":"webp","name":"Изголовье и прикроватный столик","w":1122,"h":1402,"sunset":true},
      ["День","Закат"]
    ),
    ...withSunset({"id":"15","ext":"webp","name":"Стеллаж и дверь","w":3200,"h":4000,"compareKey":"shelves-sun"}, "17", "shelves", {other:{"id":"16","ext":"webp","name":"Стеллаж и дверь","w":3200,"h":4000,"lightLabel":"Солнце"},labels:["День","Солнце"],label:"Солнце"}),
    ...paired(
      {"id":"03","ext":"jpg","name":"Кровать у окна","w":2000,"h":1600,"compareKey":"bed"},
      {"id":"04","ext":"webp","name":"Кровать у окна","w":1402,"h":1122,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"05","ext":"jpg","name":"Вид от кровати к двери","w":2000,"h":1600,"compareKey":"door"},
      {"id":"06","ext":"webp","name":"Вид от кровати к двери","w":2000,"h":1600,"sunset":true},
      ["День","Закат"]
    ),
    ...paired(
      {"id":"07","ext":"webp","name":"Вид из спальни в коридор","w":1053,"h":1494,"compareKey":"corridor"},
      {"id":"08","ext":"webp","name":"Вид из спальни в коридор","w":1038,"h":1515,"sunset":true},
      ["День","Закат"]
    ),
    {"id":"01","ext":"webp","name":"Коридор","w":1122,"h":1402,"compareKey":"sculpture"},
    ...paired(
      {"id":"02","ext":"jpg","name":"Вид на ванну","w":1600,"h":2000,"compareKey":"bath","asset":"bath/11"},
      {"id":"18","ext":"webp","name":"Вид на ванну","w":1122,"h":1402,"sunset":true},
      ["День","Закат"]
    )
  ] },
  {
  name: 'Мастер-санузел',
  folder: 'bath',
  views: [
    { id: '07', name: 'Тумба и душ', w: 1600, h: 2100 },
    { id: '06', name: 'Вид из душевой', w: 1600, h: 2100 },
    { id: '04', name: 'Два зеркала', w: 1600, h: 2000 },
    { id: '02', name: 'Тумба в деталях', w: 1600, h: 2100 },
    { id: '03', name: 'Ванна и панели', w: 1600, h: 2000 },
    { id: '05', name: 'Стена за сантехникой', w: 1600, h: 2000 },
    { id: '12', name: 'Ниши в стеновых панелях', w: 1053, h: 1494 },
    { id: '08', name: 'Душевая и ванна', w: 1094, h: 1437 },
    { id: '09', name: 'Полка в душевой', w: 1122, h: 1402, dayOnly: true },
    { id: '10', name: 'Ванна и душ, вид спереди', w: 2000, h: 1600, dayExt: 'jpg' },
    ...paired(
      { id: '11', name: 'Вид на ванну из коридора', w: 1600, h: 2000, ext: 'jpg', compareKey: 'bath' },
      { id: '13', name: 'Вид на ванну из коридора', w: 1122, h: 1402, ext: 'webp', asset: 'bedroom/18', sunset: true },
      ['День','Закат']
    )
  ]
},
  { name: "Детская", folder: "nursery", views: [
    ...paired(
      {"id":"01","ext":"jpg","name":"Светлый шкаф","w":1600,"h":2000,"compareKey":"wardrobe-finish"},
      {"id":"02","ext":"jpg","name":"Тёмный шкаф","w":1600,"h":2000},
      ["Светлый","Тёмный"], 63
    ),
    ...paired(
      {"id":"03","ext":"jpg","name":"Рабочее место, светлый шкаф","w":1600,"h":2000,"compareKey":"desk"},
      {"id":"04","ext":"jpg","name":"Рабочее место, тёмный шкаф","w":1600,"h":2000},
      ["Светлый","Тёмный"], 68
    ),
    {"id":"05","ext":"jpg","name":"Стол у окна","w":1600,"h":2000},
    ...paired(
      {"id":"06","ext":"jpg","name":"Кровать, светлая отделка","w":1600,"h":2000,"compareKey":"bed-side"},
      {"id":"07","ext":"jpg","name":"Кровать, тёплая отделка","w":1600,"h":2000},
      ["Светлый","Тёплый"]
    ),
    ...withDetail(
      {"id":"08","ext":"avif","name":"Изголовье, светлая отделка","w":1600,"h":2000,"compareKey":"headboard"},
      {"id":"10","ext":"avif","name":"Изголовье, тёплая отделка","w":1600,"h":2000},
      ["Светлый","Тёплый"],
      {"id":"09","ext":"avif","name":"Изголовье и дверь, тёплая отделка","w":1600,"h":2000},
      "С дверью"
    ),
    ...paired(
      {"id":"11","ext":"avif","name":"Кровать и дверь, светлый шкаф","w":1600,"h":2000,"compareKey":"bed-door"},
      {"id":"12","ext":"avif","name":"Кровать и дверь, тёмный шкаф","w":1600,"h":2000},
      ["Светлый","Тёмный"], 40
    )
  ] }
];
function src(room, view, part) {
  const base = 'assets/' + (view.asset ?? room.folder + '/' + view.id);
  const revision = view.revision ? '?v=' + view.revision : '';
  if (part === 'thumb') return base + '-thumb.webp' + revision;
  if (view.ext) return base + '.' + view.ext + revision;
  return base + '-' + part + '.' + (view[part + 'Ext'] ?? 'webp') + revision;
}
const isStill = view => view.dayOnly || (view.ext && !view.pair);

// A comparison has one place in the sequence. Multiple light pairs can
// share a left view. Keep the member IDs for existing drafts and links.
function groupedViews(room, ids) {
  const originals = room.originals ?? room.views;
  const byId = new Map(originals.map(v => [v.id,v]));
  const groups = new Map();
  for (const id of new Set([...(ids ?? []), ...byId.keys()])) {
    const member = byId.get(id);
    if (!member) continue;
    const view = member.parent ?? member.pair?.left ?? member;
    if (!groups.has(view.id)) groups.set(view.id, {id:view.id, view, members:[]});
    groups.get(view.id).members.push(id);
  }
  return [...groups.values()];
}
