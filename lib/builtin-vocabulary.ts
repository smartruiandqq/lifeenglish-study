import type { EnglishItem } from "./types";

export type BuiltinWord = EnglishItem & { category: string; grade: number };

function group(category: string, grade: number, rows: Array<[string, string]>): BuiltinWord[] {
  return rows.map(([en, zh]) => ({ en, zh, category, grade }));
}

// 小学 1–6 年级日常生活核心词汇，共 200 个。按主题维护，供资产库为空时轮换使用。
export const BUILTIN_VOCABULARY: BuiltinWord[] = [
  ...group("家庭人物", 1, [
    ["family", "家庭"], ["father", "爸爸"], ["mother", "妈妈"], ["parent", "父母"],
    ["brother", "兄弟"], ["sister", "姐妹"], ["grandpa", "爷爷；外公"], ["grandma", "奶奶；外婆"],
    ["baby", "婴儿"], ["child", "孩子"], ["boy", "男孩"], ["girl", "女孩"], ["friend", "朋友"],
    ["teacher", "老师"], ["student", "学生"], ["doctor", "医生"], ["nurse", "护士"], ["farmer", "农民"],
    ["driver", "司机"], ["people", "人们"],
  ]),
  ...group("学校学习", 1, [
    ["school", "学校"], ["classroom", "教室"], ["class", "班级；课"], ["book", "书"], ["notebook", "笔记本"],
    ["pencil", "铅笔"], ["pen", "钢笔"], ["eraser", "橡皮"], ["ruler", "尺子"], ["bag", "书包；袋子"],
    ["desk", "书桌"], ["chair", "椅子"], ["paper", "纸"], ["picture", "图片"], ["word", "单词"],
    ["story", "故事"], ["question", "问题"], ["answer", "答案"], ["homework", "家庭作业"], ["lesson", "课程"],
  ]),
  ...group("家庭物品", 2, [
    ["home", "家"], ["room", "房间"], ["bedroom", "卧室"], ["kitchen", "厨房"], ["bathroom", "浴室"],
    ["door", "门"], ["window", "窗户"], ["table", "桌子"], ["bed", "床"], ["sofa", "沙发"],
    ["lamp", "台灯"], ["clock", "时钟"], ["cup", "杯子"], ["bowl", "碗"], ["plate", "盘子"],
    ["spoon", "勺子"], ["fork", "叉子"], ["bottle", "瓶子"], ["phone", "电话；手机"], ["computer", "电脑"],
  ]),
  ...group("食物饮品", 2, [
    ["food", "食物"], ["water", "水"], ["milk", "牛奶"], ["juice", "果汁"], ["bread", "面包"],
    ["rice", "米饭"], ["noodle", "面条"], ["egg", "鸡蛋"], ["meat", "肉"], ["fish", "鱼肉"],
    ["apple", "苹果"], ["banana", "香蕉"], ["orange", "橙子"], ["grape", "葡萄"], ["watermelon", "西瓜"],
    ["tomato", "西红柿"], ["potato", "土豆"], ["carrot", "胡萝卜"], ["cake", "蛋糕"], ["breakfast", "早餐"],
  ]),
  ...group("常见动物", 2, [
    ["animal", "动物"], ["cat", "猫"], ["dog", "狗"], ["bird", "鸟"], ["duck", "鸭子"],
    ["chicken", "鸡"], ["rabbit", "兔子"], ["mouse", "老鼠"], ["pig", "猪"], ["cow", "奶牛"],
    ["horse", "马"], ["sheep", "绵羊"], ["monkey", "猴子"], ["panda", "熊猫"], ["tiger", "老虎"],
    ["lion", "狮子"], ["elephant", "大象"], ["bear", "熊"], ["snake", "蛇"], ["butterfly", "蝴蝶"],
  ]),
  ...group("身体衣物", 3, [
    ["body", "身体"], ["head", "头"], ["face", "脸"], ["eye", "眼睛"], ["ear", "耳朵"],
    ["nose", "鼻子"], ["mouth", "嘴巴"], ["hand", "手"], ["arm", "手臂"], ["leg", "腿"],
    ["foot", "脚"], ["hair", "头发"], ["shirt", "衬衫"], ["T-shirt", "T恤"], ["dress", "连衣裙"],
    ["coat", "外套"], ["trousers", "裤子"], ["shoe", "鞋"], ["hat", "帽子"], ["glasses", "眼镜"],
  ]),
  ...group("自然天气", 3, [
    ["sun", "太阳"], ["moon", "月亮"], ["star", "星星"], ["sky", "天空"], ["cloud", "云"],
    ["rain", "雨"], ["snow", "雪"], ["wind", "风"], ["weather", "天气"], ["spring", "春天"],
    ["summer", "夏天"], ["autumn", "秋天"], ["winter", "冬天"], ["tree", "树"], ["flower", "花"],
    ["grass", "草"], ["river", "河流"], ["mountain", "山"], ["sea", "大海"], ["earth", "地球"],
  ]),
  ...group("场所交通", 4, [
    ["park", "公园"], ["shop", "商店"], ["supermarket", "超市"], ["hospital", "医院"], ["library", "图书馆"],
    ["restaurant", "餐馆"], ["station", "车站"], ["street", "街道"], ["city", "城市"], ["village", "村庄"],
    ["bus", "公共汽车"], ["car", "小汽车"], ["taxi", "出租车"], ["train", "火车"], ["plane", "飞机"],
    ["bike", "自行车"], ["boat", "小船"], ["road", "道路"], ["trip", "旅行"], ["map", "地图"],
  ]),
  ...group("日常动作", 4, [
    ["go", "去"], ["come", "来"], ["walk", "走路"], ["run", "跑步"], ["jump", "跳"],
    ["sit", "坐"], ["stand", "站立"], ["eat", "吃"], ["drink", "喝"], ["sleep", "睡觉"],
    ["read", "阅读"], ["write", "写"], ["listen", "听"], ["speak", "说"], ["look", "看"],
    ["play", "玩"], ["sing", "唱歌"], ["dance", "跳舞"], ["help", "帮助"], ["learn", "学习"],
  ]),
  ...group("描述时间", 5, [
    ["big", "大的"], ["small", "小的"], ["long", "长的"], ["short", "短的"], ["new", "新的"],
    ["old", "旧的；年老的"], ["happy", "开心的"], ["sad", "难过的"], ["good", "好的"], ["beautiful", "美丽的"],
    ["morning", "早晨"], ["afternoon", "下午"], ["evening", "傍晚"], ["night", "夜晚"], ["today", "今天"],
    ["tomorrow", "明天"], ["yesterday", "昨天"], ["week", "星期"], ["month", "月"], ["year", "年"],
  ]),
];
