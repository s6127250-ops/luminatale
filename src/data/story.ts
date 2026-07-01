import type { NightInput, Story, StorySegment, UserProfile } from "../types";

type StoryPart = StorySegment["part"];

interface StoryOutline {
  protagonist: string;
  companion: string;
  place: string;
  relationship: string;
  importantObject: string;
  throughline: string;
  userClues: string[];
  title: string;
  theme: string;
  sceneMotif: string;
}

interface InferredWorld {
  place: string;
  importantObject: string;
  companion: string;
  title: string;
  motif: string;
}

const partMeta: Record<StoryPart, { heading: string; ratio: number; intensity: number; brightness: number; color: string }> = {
  entering: { heading: "进入故事", ratio: 0.2, intensity: 0.38, brightness: 0.72, color: "#E3C58D" },
  development: { heading: "情节展开", ratio: 0.4, intensity: 0.32, brightness: 0.54, color: "#78958E" },
  quieting: { heading: "逐渐安静", ratio: 0.25, intensity: 0.18, brightness: 0.34, color: "#86654D" },
  sleep: { heading: "进入睡眠", ratio: 0.15, intensity: 0.06, brightness: 0.15, color: "#27314D" },
};

const countHan = (text: string) => (text.match(/[\u4e00-\u9fff]/g) || []).length;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const variantWorlds: Record<string, InferredWorld> = {
  harbor: {
    place: "海边灯塔下的旧码头",
    importantObject: "旧船舱里的一盏铜灯",
    companion: "守灯人阿岚",
    title: "海边灯塔与旧船",
    motif: "潮声、灯塔、旧船和夜里的海风",
  },
  rain: {
    place: "雨声很轻的旧街窗边",
    importantObject: "一把收好的深蓝旧伞",
    companion: "修伞人闻叔",
    title: "窗边那场很轻的雨",
    motif: "雨声、窗光、旧伞和慢慢变暗的街灯",
  },
  forest: {
    place: "安静的杉树林",
    importantObject: "一只放着松针的旧木盒",
    companion: "守林人南音",
    title: "杉树林里的小木盒",
    motif: "树影、松针、木盒和很低的风声",
  },
  stars: {
    place: "夜航小邮船的观星甲板",
    importantObject: "一张折过两次的星图",
    companion: "邮船领航员知夏",
    title: "夜航邮船上的星图",
    motif: "星图、船灯、远处的月光和缓慢航线",
  },
  orchard: {
    place: "夏夜果园旁的小店",
    importantObject: "一只草莓色的玻璃碗",
    companion: "看店人小满",
    title: "夏天的草莓冰淇淋",
    motif: "果园、草莓色玻璃碗、融化的甜香和傍晚的风",
  },
};

const variantClues: Record<string, string[]> = {
  harbor: ["海边灯塔", "旧船", "潮声"],
  rain: ["雨声", "窗边", "旧伞"],
  forest: ["杉树林", "木盒", "低风"],
  stars: ["星图", "夜航", "远光"],
  orchard: ["夏夜果园", "草莓冰淇淋", "小店"],
};

const tokenize = (source: string) =>
  source
    .replace(/[，。！？、,.!?；;：:\n\r]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);

const extractKeywords = (input: NightInput) => {
  const source = [input.text, input.voiceNote, input.imageName ? `一张名为${input.imageName}的图像` : ""].filter(Boolean).join(" ");
  const tokens = tokenize(source);
  const worldClues = input.worldVariant ? variantClues[input.worldVariant] : undefined;
  if (worldClues) {
    const firstUserClue = tokens[0] ? [tokens[0]] : [];
    return [...firstUserClue, ...worldClues].slice(0, 3);
  }
  if (tokens.length) return tokens.slice(0, 3);

  if (source.includes("海") || source.includes("灯塔") || source.includes("船")) return ["海边灯塔", "旧船", "潮声"];
  if (source.includes("雨")) return ["雨声", "窗边", "旧伞"];
  if (source.includes("森林") || source.includes("树")) return ["杉树林", "木屋", "低风"];
  if (source.includes("星") || source.includes("宇宙")) return ["星图", "夜航", "远光"];
  if (source.includes("草莓") || source.includes("冰淇淋")) return ["夏天", "草莓冰淇淋", "小店"];
  return ["海边", "星图", "慢慢回家"];
};

function inferWorld(input: NightInput, clues: string[]): InferredWorld {
  if (input.worldVariant && variantWorlds[input.worldVariant]) {
    return variantWorlds[input.worldVariant];
  }

  const source = [input.text, input.voiceNote, input.imageName, clues.join(" "), input.worldVariant].join(" ").toLowerCase();

  if (/[海港码头灯塔船舟潮浪]/.test(source) || source.includes("harbor")) {
    return {
      place: "海边灯塔下的旧码头",
      importantObject: "旧船舱里的一盏铜灯",
      companion: "守灯人阿岚",
      title: "海边灯塔与旧船",
      motif: "潮声、灯塔、旧船和夜里的海风",
    };
  }

  if (/[雨伞窗檐]/.test(source)) {
    return {
      place: "雨声很轻的旧街窗边",
      importantObject: "一把收好的深蓝旧伞",
      companion: "修伞人闻叔",
      title: "窗边那场很轻的雨",
      motif: "雨声、窗光、旧伞和慢慢变暗的街灯",
    };
  }

  if (/[森林树林树木叶山]/.test(source)) {
    return {
      place: "安静的杉树林",
      importantObject: "一只放着松针的旧木盒",
      companion: "守林人南音",
      title: "杉树林里的小木盒",
      motif: "树影、松针、木盒和很低的风声",
    };
  }

  if (/[星宇宙月银河]/.test(source)) {
    return {
      place: "夜航小邮船的观星甲板",
      importantObject: "一张折过两次的星图",
      companion: "邮船领航员知夏",
      title: "夜航邮船上的星图",
      motif: "星图、船灯、远处的月光和缓慢航线",
    };
  }

  if (/[草莓冰淇淋夏天甜]/.test(source)) {
    return {
      place: "夏夜果园旁的小店",
      importantObject: "一只草莓色的玻璃碗",
      companion: "看店人小满",
      title: "夏天的草莓冰淇淋",
      motif: "果园、草莓色玻璃碗、融化的甜香和傍晚的风",
    };
  }

  return {
    place: "月光下的旧码头",
    importantObject: "一枚温热的铜纽扣",
    companion: "看灯人阿岚",
    title: `关于${clues[0]}的夜路`,
    motif: `${clues.join("、")}和一条慢慢变暗的夜路`,
  };
}

function buildOutline(profile: UserProfile, input: NightInput): StoryOutline {
  const userClues = extractKeywords(input);
  const world = inferWorld(input, userClues);
  const protagonist = profile.nickname?.trim() || "旅人";

  return {
    protagonist,
    companion: world.companion,
    place: world.place,
    relationship: `${world.companion}是熟悉这条夜路的同行者，保持距离，也保持照看`,
    importantObject: world.importantObject,
    throughline: `${userClues[0]}被转化成${world.importantObject}里的一点低光，并沿着${world.place}的夜路慢慢变轻`,
    userClues,
    title: world.title,
    theme: `${profile.favoriteGenre}里的${profile.sleepNeed}`,
    sceneMotif: world.motif,
  };
}

function baseParagraphs(part: StoryPart, outline: StoryOutline) {
  const [firstClue, secondClue, thirdClue] = outline.userClues;

  if (part === "entering") {
    return [
      `${outline.protagonist}来到${outline.place}的时候，天色已经低下来。${outline.sceneMotif}先在远处铺开，像给夜晚留出一条窄窄的小路。${outline.companion}站在入口旁，手里托着${outline.importantObject}，没有问来处，只把灯放到路边，让光先落稳。`,
      `${firstClue}被放在故事开头。它不是问题，也不是答案，只像一粒还有余温的星屑，安静地落进${outline.importantObject}旁边。光把它包住，边缘变得柔和，像白天留下的一小块硬角，被夜色慢慢磨平。`,
      `${outline.place}有一个旧习惯：所有经过这里的片段，都会先寄存在灯下，等天亮以后再决定去处。${outline.protagonist}沿着微光往前走，身后的现实声响一点点变远，只剩脚步和${outline.sceneMotif}里最安静的那一部分。`,
    ];
  }

  if (part === "development") {
    return [
      `路沿着${outline.place}慢慢展开。${outline.companion}没有走在前面太远，总保持在一伸手就能看见的位置。${outline.importantObject}在掌心里发出暖而低的光，照见${outline.sceneMotif}，也照见${secondClue || firstClue}被折成很小的一角，暂时不再占满整个夜晚。`,
      `他们经过一排低低的窗。每一扇窗里都放着别人留下的轻声片段：没有寄出的信变成一片叶子，来不及整理的担心变成一杯温水，很久以前的委屈变成一枚小小的贝壳。${firstClue}也在这些物件旁边找到位置，避开比较，避开解释，只保留一小片安静的重量。`,
      `${outline.companion}把${outline.importantObject}放到一张窄桌上，桌面映出今晚的线索。${thirdClue || "微光"}像一条很细的银线，从灯边绕过去，又回到${outline.protagonist}身边。线没有拉紧，也没有带出新的任务，只证明故事仍在同一条路上继续。`,
      `风从${outline.place}的边缘吹来，带着${outline.sceneMotif}。${outline.protagonist}和${outline.companion}坐了一会儿，远处传来缓慢的水声。那声音不像钟表，不计算时间，只一下一下把夜晚铺平。${outline.importantObject}的光跟着水声轻轻起伏，白天的纹理被慢慢折进更暗的颜色里。`,
      `${outline.companion}指向一条回廊。回廊两侧没有新的房间，只有同一条路在更深的夜色里转了个弯。${firstClue}、${secondClue || "那一点余响"}和${thirdClue || "柔和的光"}都被收在灯下，没有变成评语，也没有变成结论。它们只是故事里的三颗低亮星，陪着脚步继续往前。`,
    ];
  }

  if (part === "quieting") {
    return [
      `走过回廊以后，${outline.place}安静了许多。${outline.companion}不再介绍新的东西，只把${outline.importantObject}递还给${outline.protagonist}。灯的温度很轻，像一小片盖在手心里的月光。刚才那些线索仍在，只是都变小了，像远处水面上的点点倒影。`,
      `${outline.protagonist}坐在一处低台阶上，背后是熟悉的墙，前面仍是刚才那条路。没有新的人来，也没有新的门打开。${outline.companion}坐在旁边，呼吸很慢，像在陪夜色一起变深。${outline.importantObject}里收着${firstClue}，也收着没有说完的部分，它们被放得稳稳的。`,
      `故事开始把句子放短。风经过的时候，只带走一点点声音；水声回来的时候，也只留下一点点亮。${outline.throughline}这件事已经在发生。它不急，也不响，只一点一点把白天松开。`,
    ];
  }

  return [
    `${outline.place}没有再变成别的地方。${outline.companion}也没有再提出新的方向。${outline.importantObject}留在近处，光比刚才更低，低到只够照见手边一小圈安稳的影子。`,
    `水声慢下来。风声慢下来。${firstClue}也慢下来。它们都没有消失，只是被夜色轻轻放远。${outline.companion}把脚步停在同一个位置，最后一层光慢慢贴近地面。后面的路留在梦里，保持原来的方向。`,
    `灯还亮着一点。${outline.place}还在原来的地方。${outline.importantObject}守着今晚留下的线索。句子越来越短。亮光越来越低。夜色合拢，故事停在安静处。`,
  ];
}

function expandPart(part: StoryPart, outline: StoryOutline, targetHan: number, offset: number) {
  const paragraphs = baseParagraphs(part, outline);
  const markers = [
    "路的第一处转弯", "低矮木栏旁", "月光落到脚边", "旧石阶前", "风从背后绕来",
    "灯影贴近掌心", "水声变得清楚", "回廊安静下来", "夜色往下沉", "脚步重新放轻",
    "远处的窗暗下来", "木头气味浮起来", "小路微微转弯", "星光停在栏杆上", "呼吸慢慢对齐",
    "影子靠近墙边", "潮气轻轻退开", "灯芯安稳下来", "手心重新暖起来", "故事留出停顿",
    "夜风压低声音", "路面变得平整", "旧墙收住回声", "月色铺过门槛", "远处水面变暗",
    "最后一点亮光停稳", "安静覆盖肩头", "同一个方向显得更清楚",
  ];
  const builders = [
    (marker: string) => `${marker}时，同一阵风又轻轻回来，经过${outline.importantObject}时没有带来新的消息，只把已经在这里的光吹得更均匀。${marker}时，${outline.companion}仍在旁边，距离不近不远，像夜路上的一个稳定坐标。`,
    (marker: string) => `${marker}时，${outline.userClues[0]}仍然被好好收着，位置没有改变。${marker}时，它被放在故事的同一条线里，和${outline.place}的夜色、脚下的路、手边的灯一起，慢慢变成可以承受的重量。`,
    (marker: string) => `${marker}时，尚未落地的片段也停了下来。${marker}时，${outline.companion}只是把步子放慢，所有东西都还在原处，没有因为暂时不处理而散开。`,
    (marker: string) => `${marker}时，夜色没有加深成压力，只像一层柔软的布，盖住锋利的边。${marker}时，${outline.importantObject}的光贴着指尖，提醒这段故事仍然沿着同一条方向往前。`,
    (marker: string) => `${marker}时，${outline.place}的轮廓始终没有改变，刚才看见的路、墙边的影子和远处的微光都还在。${marker}时，故事没有转向别处，只把同一个地方讲得更熟悉一点。`,
    (marker: string) => `${marker}时，${outline.importantObject}没有变亮，也没有突然变暗，只稳稳地把今晚留下的线索照在同一小片光里。${marker}时，物件、地点和同行的人都保持原样，故事因此连在一起。`,
  ];

  let index = 0;
  while (countHan(paragraphs.join("")) < targetHan) {
    const supplementIndex = index + offset;
    paragraphs.push(builders[supplementIndex % builders.length](markers[supplementIndex % markers.length]));
    index += 1;
  }

  return paragraphs.join("\n\n");
}

function buildStoryParts(outline: StoryOutline, totalDuration: number): StorySegment[] {
  const scaledTotal = Math.round((totalDuration / 15) * 3600);
  const targetTotal = totalDuration >= 15 ? clamp(scaledTotal, 3200, 4200) : clamp(scaledTotal, 900, 3000);
  const orderedParts: StoryPart[] = ["entering", "development", "quieting", "sleep"];
  let startTime = 0;

  return orderedParts.map((part, index) => {
    const meta = partMeta[part];
    const duration = Math.round(totalDuration * 60 * meta.ratio);
    const segment: StorySegment = {
      id: `segment-${index + 1}`,
      part,
      heading: meta.heading,
      startTime,
      duration,
      text: expandPart(part, outline, Math.round(targetTotal * meta.ratio), index * 9),
      emotion: part,
      narrativeIntensity: meta.intensity,
      lightColor: meta.color,
      brightness: meta.brightness,
      transitionDuration: 8 + index * 5,
      narrationSpeed: 0.92 - index * 0.07,
      narrationVolume: 0.78 - index * 0.16,
      pauseAfter: 1.5 + index,
      isSleepTransition: part === "sleep",
    };
    startTime += duration;
    return segment;
  });
}

function ensureMinimumLength(story: Story) {
  const totalHan = storyTextLength(story);
  if (story.totalDuration !== 15 || totalHan >= 3200) return story;

  const missing = 3200 - totalHan;
  const development = story.segments.find((segment) => segment.part === "development");
  if (!development) return story;

  const bridge = `\n\n${story.outline.protagonist}和${story.outline.companion}继续沿着同一条路走了一小段。${story.outline.importantObject}照着同一个方向，没有引出新的任务，只把先前提到的线索整理得更松、更清楚。${story.outline.place}的夜色稳稳停在周围，让${story.outline.throughline}慢慢完成。`;
  development.text += bridge.repeat(Math.ceil(missing / countHan(bridge)));
  return story;
}

export function generateStory(profile: UserProfile, input: NightInput): Story {
  const outline = buildOutline(profile, input);
  const totalDuration = profile.defaultDuration;
  const story: Story = {
    id: crypto.randomUUID(),
    title: outline.title,
    theme: outline.theme,
    totalDuration,
    outline: {
      protagonist: outline.protagonist,
      companion: outline.companion,
      place: outline.place,
      relationship: outline.relationship,
      importantObject: outline.importantObject,
      throughline: outline.throughline,
    },
    segments: buildStoryParts(outline, totalDuration),
    createdAt: new Date().toISOString(),
    clues: {
      remembered: outline.userClues,
      destination: outline.place,
      rhythm: "慢慢展开，再逐渐变暗",
      lightMood: input.feeling || "暖星光与低亮度深蓝",
    },
  };

  return ensureMinimumLength(story);
}

export function createContinuationStory(baseStory: Story, minutes: 5 | 10): Story {
  const outline: StoryOutline = {
    ...baseStory.outline,
    userClues: baseStory.clues.remembered,
    title: `${baseStory.title}的余梦`,
    theme: baseStory.theme,
    sceneMotif: `${baseStory.outline.place}、${baseStory.outline.importantObject}和更低的星光`,
  };

  return {
    ...baseStory,
    id: crypto.randomUUID(),
    title: outline.title,
    totalDuration: minutes,
    segments: buildStoryParts(outline, minutes),
    createdAt: new Date().toISOString(),
  };
}

export const storyTextLength = (story: Story) => countHan(story.segments.map((segment) => segment.text).join(""));
