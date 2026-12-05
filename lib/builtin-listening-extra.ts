import type { ListeningContent } from "./types";

type Level = ListeningContent["level"];
function dialogue(id: string, level: Level, title: string, description: string, rows: Array<[string, string, string]>): ListeningContent {
  return { id: `built-in-${id}`, level, type: "dialogue", title, description, source: "built-in", createdAt: 0, lines: rows.map(([role, en, zh], index) => ({ id: String(index + 1), role, en, zh })) };
}
function story(id: string, level: Level, title: string, description: string, rows: Array<[string, string]>): ListeningContent {
  return { id: `built-in-${id}`, level, type: "story", title, description, source: "built-in", createdAt: 0, lines: rows.map(([en, zh], index) => ({ id: String(index + 1), en, zh })) };
}

// 扩展内容：与主文件中的 12 篇合并后，每个年级、每种类型各 3 篇。
export const EXTRA_LISTENING: ListeningContent[] = [
  dialogue("g1-hello", 1, "新朋友", "第一次见面打招呼", [
    ["Ben", "Hello! My name is Ben.", "你好！我叫本。"], ["May", "Hi, Ben. I am May.", "你好，本。我是梅。"],
    ["Ben", "Nice to meet you.", "很高兴认识你。"], ["May", "Nice to meet you, too.", "我也很高兴认识你。"],
    ["Ben", "Let us play together.", "我们一起玩吧。"],
  ]),
  dialogue("g1-colors", 1, "我喜欢的颜色", "谈谈身边的颜色", [
    ["Lily", "What color is your bag?", "你的书包是什么颜色？"], ["Sam", "It is blue.", "它是蓝色的。"],
    ["Lily", "My bag is red.", "我的书包是红色的。"], ["Sam", "I like red, too.", "我也喜欢红色。"],
    ["Lily", "Look! The flower is yellow.", "看！这朵花是黄色的。"],
  ]),
  story("g1-duck", 1, "The Little Duck", "小鸭子找妈妈", [
    ["A little duck is by the pond.", "一只小鸭子在池塘边。"], ["It cannot see its mother.", "它看不到妈妈。"],
    ["It calls, Quack, quack!", "它叫着：嘎嘎！"], ["Mother Duck swims over.", "鸭妈妈游了过来。"],
    ["They go home together.", "它们一起回家了。"],
  ]),
  story("g1-kite", 1, "The Blue Kite", "一只飞上天空的风筝", [
    ["I have a blue kite.", "我有一只蓝色的风筝。"], ["Dad and I go to the park.", "爸爸和我去公园。"],
    ["The wind begins to blow.", "风开始吹了。"], ["My kite flies very high.", "我的风筝飞得很高。"],
    ["I run and laugh under the sky.", "我在天空下奔跑欢笑。"],
  ]),
  dialogue("g2-playground", 2, "操场上", "邀请同学一起玩", [
    ["Jack", "Do you want to play football?", "你想踢足球吗？"], ["Lucy", "Yes, I do.", "是的，我想。"],
    ["Jack", "Let us ask Mike, too.", "我们也叫上迈克吧。"], ["Lucy", "Good idea!", "好主意！"],
    ["Mike", "I am ready. Let us go!", "我准备好了。我们走吧！"],
  ]),
  dialogue("g2-lunch", 2, "午餐盒", "聊聊午餐吃什么", [
    ["Anna", "What is in your lunch box?", "你的午餐盒里有什么？"], ["Joe", "I have rice and chicken.", "我有米饭和鸡肉。"],
    ["Anna", "I have bread and an egg.", "我有面包和一个鸡蛋。"], ["Joe", "Would you like an orange?", "你想要一个橙子吗？"],
    ["Anna", "Yes, please. Thank you.", "好的，谢谢你。"],
  ]),
  story("g2-puppy", 2, "A Sleepy Puppy", "困倦的小狗", [
    ["Max is a small brown puppy.", "马克斯是一只棕色的小狗。"], ["He runs around the garden all morning.", "它整个上午都在花园里跑。"],
    ["He plays with a yellow ball.", "它玩一个黄色的球。"], ["Soon, Max feels very tired.", "很快，马克斯觉得很累。"],
    ["He sleeps under the warm sun.", "它在温暖的阳光下睡着了。"],
  ]),
  story("g2-birthday", 2, "A Birthday Cake", "一起准备生日蛋糕", [
    ["Today is Emma's birthday.", "今天是艾玛的生日。"], ["Her family makes a big cake.", "她的家人做了一个大蛋糕。"],
    ["They put six candles on it.", "他们在蛋糕上放了六根蜡烛。"], ["Emma closes her eyes and makes a wish.", "艾玛闭上眼睛许愿。"],
    ["Everyone sings and claps.", "大家唱歌并鼓掌。"],
  ]),
  dialogue("g3-weather", 3, "今天的天气", "为出门选择衣服", [
    ["Mom", "It is cold and windy today.", "今天寒冷而且有风。"], ["Child", "Can I wear my new coat?", "我可以穿新外套吗？"],
    ["Mom", "Yes, and take your hat, too.", "可以，也带上帽子。"], ["Child", "Will it rain this afternoon?", "今天下午会下雨吗？"],
    ["Mom", "No, it will be sunny later.", "不会，晚些时候会晴朗。"],
  ]),
  dialogue("g3-bus", 3, "乘公共汽车", "询问车站和座位", [
    ["Child", "Does this bus go to the zoo?", "这辆公交车去动物园吗？"], ["Driver", "Yes, it does.", "是的。"],
    ["Child", "Where should I get off?", "我应该在哪里下车？"], ["Driver", "Get off at Green Park.", "在绿园站下车。"],
    ["Child", "Thank you for telling me.", "谢谢你告诉我。"],
  ]),
  story("g3-garden", 3, "Grandma's Garden", "奶奶花园里的春天", [
    ["Grandma has a garden behind her house.", "奶奶家后面有一个花园。"], ["Red and yellow flowers grow there.", "那里长着红色和黄色的花。"],
    ["I help her water them every morning.", "我每天早晨帮她浇水。"], ["Butterflies dance above the flowers.", "蝴蝶在花朵上方飞舞。"],
    ["We sit together and enjoy the sweet smell.", "我们坐在一起享受花香。"],
  ]),
  story("g3-hat", 3, "The Lost Hat", "找回被风吹走的帽子", [
    ["A strong wind blows Ben's hat away.", "一阵大风吹走了本的帽子。"], ["The hat flies across the playground.", "帽子飞过操场。"],
    ["Ben runs after it, but it is too fast.", "本在后面追，但帽子太快了。"], ["A tall girl catches it near the gate.", "一个高个子女孩在大门旁接住了它。"],
    ["Ben thanks her and holds his hat tightly.", "本感谢她，并紧紧抓住帽子。"],
  ]),
  dialogue("g4-restaurant", 4, "在餐馆", "点一份健康的晚餐", [
    ["Waiter", "May I take your order?", "可以点餐了吗？"], ["Child", "I would like some noodles with vegetables.", "我想要蔬菜面。"],
    ["Waiter", "Would you like something to drink?", "你想喝点什么吗？"], ["Child", "A glass of orange juice, please.", "请给我一杯橙汁。"],
    ["Waiter", "Your meal will be ready soon.", "您的餐很快就好。"],
  ]),
  dialogue("g4-doctor", 4, "去看医生", "描述身体不舒服", [
    ["Doctor", "What is the matter?", "你怎么了？"], ["Child", "I have a headache and a sore throat.", "我头疼，喉咙也痛。"],
    ["Doctor", "Do you have a fever?", "你发烧吗？"], ["Child", "No, but I feel very tired.", "不发烧，但我觉得很累。"],
    ["Doctor", "Drink warm water and get some rest.", "喝些温水，好好休息。"],
  ]),
  story("g4-camp", 4, "A Night at Camp", "第一次露营", [
    ["Our class goes camping near a quiet lake.", "我们班去一个安静的湖边露营。"], ["We put up our tents before sunset.", "日落前我们搭好了帐篷。"],
    ["After dinner, we sing songs by the fire.", "晚饭后，我们在火堆旁唱歌。"], ["The sky is full of bright stars.", "天空布满明亮的星星。"],
    ["I fall asleep listening to the wind in the trees.", "我听着林间的风声入睡。"],
  ]),
  story("g4-robot", 4, "The Helpful Robot", "一个会帮忙的小机器人", [
    ["Leo builds a small robot from old boxes.", "利奥用旧盒子做了一个小机器人。"], ["The robot can carry books and open doors.", "机器人会搬书和开门。"],
    ["One day, it finds a kitten under a chair.", "一天，它在椅子下面发现一只小猫。"], ["It gently carries the kitten outside.", "它轻轻地把小猫抱到外面。"],
    ["Leo is proud of his helpful robot.", "利奥为这个乐于助人的机器人感到骄傲。"],
  ]),
  dialogue("g5-project", 5, "小组项目", "分工完成课堂展示", [
    ["Mia", "Our project is about life in the ocean.", "我们的项目是关于海洋生活的。"], ["Eric", "I can find pictures of sea animals.", "我可以找海洋动物的图片。"],
    ["Mia", "I will write the introduction.", "我来写介绍。"], ["Eric", "Shall we make a model, too?", "我们也做一个模型好吗？"],
    ["Mia", "Yes, then we can present it on Friday.", "好，这样我们星期五就可以展示了。"],
  ]),
  dialogue("g5-directions", 5, "问路", "帮助游客找到博物馆", [
    ["Visitor", "Could you tell me the way to the museum?", "你能告诉我去博物馆的路吗？"], ["Student", "Walk straight for two blocks.", "直走两个街区。"],
    ["Student", "Then turn left at the bank.", "然后在银行处左转。"], ["Visitor", "Is it far from here?", "离这里远吗？"],
    ["Student", "No, it is about a ten-minute walk.", "不远，步行大约十分钟。"],
  ]),
  story("g5-ocean", 5, "The Bottle in the Sea", "海边的一次发现", [
    ["Sara finds an old bottle on the beach.", "萨拉在海滩上发现一个旧瓶子。"], ["Inside it is a drawing of a small island.", "里面有一幅小岛的画。"],
    ["She shows it to her grandfather, who knows the place.", "她把画给爷爷看，爷爷认识那个地方。"], ["They sail there and clean rubbish from the shore.", "他们乘船去那里，清理岸边的垃圾。"],
    ["Sara leaves a new message asking others to protect the sea.", "萨拉留下一张新纸条，请大家保护海洋。"],
  ]),
  story("g5-tree", 5, "The Giving Tree", "一棵为社区遮阴的树", [
    ["A young tree grows beside a busy street.", "一棵小树长在繁忙的街道旁。"], ["Children water it during the hot summer.", "孩子们在炎热的夏天给它浇水。"],
    ["Years later, its branches become wide and strong.", "多年后，它的树枝变得宽大强壮。"], ["People rest in its shade while waiting for the bus.", "人们等公交车时在树荫下休息。"],
    ["The children know their small act has helped everyone.", "孩子们知道，他们的小行动帮助了所有人。"],
  ]),
  dialogue("g6-interview", 6, "校园采访", "采访一位运动员同学", [
    ["Reporter", "How often do you practise basketball?", "你多久练习一次篮球？"], ["Player", "I practise for an hour every afternoon.", "我每天下午练习一小时。"],
    ["Reporter", "What is the hardest part of your training?", "训练中最难的部分是什么？"], ["Player", "Staying focused when I am tired is difficult.", "疲惫时保持专注很难。"],
    ["Reporter", "What advice would you give beginners?", "你会给初学者什么建议？"],
    ["Player", "Enjoy the game and never be afraid of mistakes.", "享受比赛，永远不要害怕犯错。"],
  ]),
  dialogue("g6-screen-time", 6, "屏幕时间讨论", "交流怎样合理使用电子设备", [
    ["Tina", "I think phones are useful for learning.", "我认为手机对学习有帮助。"], ["Owen", "That is true, but they can take up too much time.", "没错，但它们可能占用太多时间。"],
    ["Tina", "We could turn them off during meals and homework.", "吃饭和做作业时可以关掉它们。"], ["Owen", "We should also spend more time outdoors.", "我们也应该多花时间在户外。"],
    ["Tina", "A clear daily plan would help us find a balance.", "明确的每日计划能帮助我们找到平衡。"],
  ]),
  story("g6-camera", 6, "The Old Camera", "旧相机里的家庭记忆", [
    ["While cleaning the attic, Maya finds an old camera.", "打扫阁楼时，玛雅发现了一台旧相机。"], ["A roll of film is still hidden inside it.", "里面还藏着一卷胶卷。"],
    ["Her family develops the photographs at a local shop.", "她的家人在当地商店冲洗了照片。"], ["The pictures show her grandparents when they were young.", "照片里是祖父母年轻时的样子。"],
    ["That evening, everyone shares stories they had almost forgotten.", "那天晚上，大家分享了几乎被遗忘的故事。"],
  ]),
  story("g6-river", 6, "The River Project", "学生们让小河恢复清澈", [
    ["A river near the school has become dirty and silent.", "学校附近的小河变得肮脏而寂静。"], ["A group of students decides to investigate the problem.", "一群学生决定调查这个问题。"],
    ["They test the water and record the rubbish they find.", "他们检测水质并记录发现的垃圾。"], ["With help from local families, they clean the riverbank.", "在当地家庭的帮助下，他们清理了河岸。"],
    ["Months later, fish return and birds gather by the water again.", "几个月后，鱼回来了，鸟儿再次聚集在水边。"],
  ]),
];
