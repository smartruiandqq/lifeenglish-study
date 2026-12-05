import type { ListeningContent, ListeningLine } from "./types";
import { EXTRA_LISTENING } from "./builtin-listening-extra";

type LineInput = Omit<ListeningLine, "id">;
function content(id: string, level: ListeningContent["level"], type: ListeningContent["type"], title: string, description: string, lines: LineInput[]): ListeningContent {
  return { id: `built-in-${id}`, level, type, title, description, source: "built-in", createdAt: 0, lines: lines.map((line, index) => ({ id: String(index + 1), ...line })) };
}

// 每个年级包含生活对话和英语故事两种类型，每篇至少 5 句。
export const BUILTIN_LISTENING: ListeningContent[] = [
  content("g1-breakfast", 1, "dialogue", "早餐时间", "家人一起吃早餐", [
    { role: "Mom", en: "Good morning!", zh: "早上好！" },
    { role: "Child", en: "Good morning, Mom.", zh: "早上好，妈妈。" },
    { role: "Mom", en: "Breakfast is ready.", zh: "早餐准备好了。" },
    { role: "Child", en: "I would like some milk.", zh: "我想喝一些牛奶。" },
    { role: "Mom", en: "Here you are.", zh: "给你。" },
    { role: "Child", en: "Thank you!", zh: "谢谢！" },
  ]),
  content("g1-ball", 1, "story", "The Red Ball", "一只滚进花园的小红球", [
    { en: "Tom has a red ball.", zh: "汤姆有一个红色的球。" },
    { en: "He plays in the garden.", zh: "他在花园里玩。" },
    { en: "The ball rolls away.", zh: "球滚走了。" },
    { en: "His dog finds the ball.", zh: "他的狗找到了球。" },
    { en: "The dog brings it back.", zh: "狗把球带了回来。" },
    { en: "Tom is very happy.", zh: "汤姆非常开心。" },
  ]),
  content("g2-classroom", 2, "dialogue", "在教室里", "同学之间借文具", [
    { role: "Amy", en: "May I use your ruler?", zh: "我可以用你的尺子吗？" },
    { role: "Tom", en: "Of course.", zh: "当然可以。" },
    { role: "Tom", en: "Here you are.", zh: "给你。" },
    { role: "Amy", en: "Thank you very much.", zh: "非常感谢。" },
    { role: "Tom", en: "You are welcome.", zh: "不客气。" },
  ]),
  content("g2-cat", 2, "story", "My Little Cat", "一只爱玩的小猫", [
    { en: "I have a little white cat.", zh: "我有一只白色的小猫。" },
    { en: "Her name is Snow.", zh: "她叫小雪。" },
    { en: "She likes to play with a box.", zh: "她喜欢玩盒子。" },
    { en: "She drinks milk every morning.", zh: "她每天早上喝牛奶。" },
    { en: "At night, she sleeps by my bed.", zh: "晚上，她睡在我的床边。" },
  ]),
  content("g3-fruit-shop", 3, "dialogue", "水果店", "买苹果和香蕉", [
    { role: "Shopkeeper", en: "Hello! What would you like?", zh: "你好！你想要什么？" },
    { role: "Child", en: "I would like three apples, please.", zh: "我想要三个苹果。" },
    { role: "Shopkeeper", en: "Would you like some bananas?", zh: "你想要一些香蕉吗？" },
    { role: "Child", en: "Yes, two bananas, please.", zh: "好的，请给我两根香蕉。" },
    { role: "Shopkeeper", en: "Here you are.", zh: "给你。" },
    { role: "Child", en: "Thank you. Goodbye!", zh: "谢谢。再见！" },
  ]),
  content("g3-rainy", 3, "story", "A Rainy Day", "下雨天也能很快乐", [
    { en: "It is raining outside.", zh: "外面正在下雨。" },
    { en: "Lily stays at home with her brother.", zh: "莉莉和弟弟待在家里。" },
    { en: "They read a funny story together.", zh: "他们一起读了一个有趣的故事。" },
    { en: "Then they draw a big rainbow.", zh: "然后他们画了一道大彩虹。" },
    { en: "They put the picture on the window.", zh: "他们把画贴在窗户上。" },
    { en: "The rainy day feels bright and warm.", zh: "这个雨天变得明亮又温暖。" },
  ]),
  content("g4-library", 4, "dialogue", "在图书馆", "寻找一本动物故事书", [
    { role: "Child", en: "Excuse me, where are the animal books?", zh: "请问，动物书在哪里？" },
    { role: "Librarian", en: "They are on the second shelf.", zh: "它们在第二层书架上。" },
    { role: "Child", en: "Can I borrow this book about elephants?", zh: "我可以借这本关于大象的书吗？" },
    { role: "Librarian", en: "Yes, you can keep it for two weeks.", zh: "可以，你可以借两周。" },
    { role: "Child", en: "Thank you for your help.", zh: "谢谢你的帮助。" },
    { role: "Librarian", en: "Enjoy your book!", zh: "祝你阅读愉快！" },
  ]),
  content("g4-bike", 4, "story", "A New Bike", "学会骑自行车", [
    { en: "Mia gets a new blue bike for her birthday.", zh: "米娅生日时得到了一辆新的蓝色自行车。" },
    { en: "At first, she cannot ride it well.", zh: "一开始，她骑得不好。" },
    { en: "Her father holds the bike and runs beside her.", zh: "爸爸扶着自行车，在她身边跑。" },
    { en: "Mia tries again and again in the park.", zh: "米娅在公园里一次又一次地尝试。" },
    { en: "Soon, she can ride without any help.", zh: "很快，她不用帮助也能骑了。" },
    { en: "She rings the bell and smiles proudly.", zh: "她按响车铃，自豪地笑了。" },
  ]),
  content("g5-trip", 5, "dialogue", "周末计划", "讨论一次家庭旅行", [
    { role: "Dad", en: "Where would you like to go this weekend?", zh: "这个周末你想去哪里？" },
    { role: "Child", en: "I would like to visit the science museum.", zh: "我想参观科学博物馆。" },
    { role: "Dad", en: "That sounds interesting. How shall we get there?", zh: "听起来很有趣。我们怎么去？" },
    { role: "Child", en: "We can take the underground.", zh: "我们可以乘地铁。" },
    { role: "Dad", en: "Good idea. Let's leave after breakfast.", zh: "好主意。我们早餐后出发。" },
    { role: "Child", en: "I will get my camera ready.", zh: "我会准备好相机。" },
  ]),
  content("g5-seed", 5, "story", "The Little Seed", "一颗种子的成长", [
    { en: "A little seed sleeps quietly under the ground.", zh: "一颗小种子静静地睡在地下。" },
    { en: "Spring arrives with warm sunshine and gentle rain.", zh: "春天带着温暖的阳光和柔和的雨水到来。" },
    { en: "The seed wakes up and grows toward the light.", zh: "种子醒来，朝着阳光生长。" },
    { en: "Its roots reach deep into the wet soil.", zh: "它的根深入湿润的土壤。" },
    { en: "Day by day, it becomes a yellow flower.", zh: "日复一日，它长成了一朵黄花。" },
    { en: "Bees and butterflies visit it every morning.", zh: "每天早晨，蜜蜂和蝴蝶都会来看它。" },
  ]),
  content("g6-environment", 6, "dialogue", "环保小组", "讨论怎样让校园更干净", [
    { role: "Leo", en: "Our playground has too much litter after lunch.", zh: "午饭后，我们的操场上有太多垃圾。" },
    { role: "Nina", en: "We should put more bins near the playground.", zh: "我们应该在操场附近多放一些垃圾桶。" },
    { role: "Leo", en: "We could also make signs about recycling.", zh: "我们还可以制作有关回收的标志。" },
    { role: "Nina", en: "Let's ask our classmates to help this Friday.", zh: "我们邀请同学们这个星期五来帮忙吧。" },
    { role: "Leo", en: "I will talk to our teacher this afternoon.", zh: "今天下午我会和老师谈谈。" },
    { role: "Nina", en: "Together, we can make a real difference.", zh: "齐心协力，我们真的可以带来改变。" },
  ]),
  content("g6-lighthouse", 6, "story", "The Light on the Hill", "暴风雨中的一盏灯", [
    { en: "A small lighthouse stands on a hill above the sea.", zh: "一座小灯塔矗立在海边的山丘上。" },
    { en: "Every evening, its keeper turns on the bright light.", zh: "每天傍晚，守塔人都会打开明亮的灯。" },
    { en: "One stormy night, a fishing boat loses its way.", zh: "一个暴风雨之夜，一艘渔船迷失了方向。" },
    { en: "The sailors see the light through the heavy rain.", zh: "水手们透过大雨看见了灯光。" },
    { en: "They follow it carefully and reach the safe harbor.", zh: "他们小心地跟随灯光，到达了安全的港口。" },
    { en: "A single light has guided everyone home.", zh: "一盏灯引导所有人平安回家。" },
  ]),
  ...EXTRA_LISTENING,
];
