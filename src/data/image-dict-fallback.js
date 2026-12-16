/* 构建失败时的兜底副本：只含 handbook 用到的角色头像数据。
   正式构建会优先从 genshin-guide 拉取最新 image-dict.js。 */
window.IMAGE_DICT = {
 "config": {
  "characters": {
   "prefix": "https://api.lunaris.moe/data/assets/avataricon/UI_AvatarIcon_",
   "ext": ".webp",
   "alt": {
    "prefix": "https://gi.yatta.moe/assets/UI/UI_AvatarIcon_",
    "ext": ".png"
   },
   "card": {
    "prefix": "https://api.lunaris.moe/data/assets/namecardpic/UI_NameCardPic_",
    "ext": "_P.png",
    "alt": {
     "prefix": "https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_",
     "ext": "_P.png"
    }
   },
   "folder": {
    "": "images/gi/avatar/",
    "art": "images/gi/art/"
   }
  }
 },
 "characters": {
  "旅行者": {
   "name": "旅行者",
   "star": 5,
   "order": 1
  },
  "旅行者·冰": {
   "name": "旅行者·冰",
   "star": 5,
   "order": 1
  },
  "安柏": {
   "name": "安柏",
   "key": "Ambor",
   "star": 4,
   "order": 2
  },
  "凯亚": {
   "name": "凯亚",
   "key": "Kaeya",
   "star": 4,
   "order": 3
  },
  "丽莎": {
   "name": "丽莎",
   "key": "Lisa",
   "star": 4,
   "order": 4
  },
  "芭芭拉": {
   "name": "芭芭拉",
   "key": "Barbara",
   "star": 4,
   "order": 5
  },
  "雷泽": {
   "name": "雷泽",
   "key": "Razor",
   "star": 4,
   "order": 6
  },
  "香菱": {
   "name": "香菱",
   "key": "Xiangling",
   "star": 4,
   "order": 7
  },
  "北斗": {
   "name": "北斗",
   "key": "Beidou",
   "star": 4,
   "order": 8
  },
  "行秋": {
   "name": "行秋",
   "key": "Xingqiu",
   "star": 4,
   "order": 9
  },
  "凝光": {
   "name": "凝光",
   "key": "Ningguang",
   "star": 4,
   "order": 10
  },
  "菲谢尔": {
   "name": "菲谢尔",
   "key": "Fischl",
   "star": 4,
   "order": 11
  },
  "班尼特": {
   "name": "班尼特",
   "key": "Bennett",
   "star": 4,
   "order": 12
  },
  "诺艾尔": {
   "name": "诺艾尔",
   "key": "Noel",
   "star": 4,
   "order": 13
  },
  "重云": {
   "name": "重云",
   "key": "Chongyun",
   "star": 4,
   "order": 14
  },
  "砂糖": {
   "name": "砂糖",
   "key": "Sucrose",
   "star": 4,
   "order": 15
  },
  "琴": {
   "name": "琴",
   "key": "Qin",
   "star": 5,
   "order": 16
  },
  "迪卢克": {
   "name": "迪卢克",
   "key": "Diluc",
   "star": 5,
   "order": 17
  },
  "七七": {
   "name": "七七",
   "key": "Qiqi",
   "star": 5,
   "order": 18
  },
  "莫娜": {
   "name": "莫娜",
   "key": "Mona",
   "star": 5,
   "order": 19
  },
  "刻晴": {
   "name": "刻晴",
   "key": "Keqing",
   "star": 5,
   "order": 20
  },
  "温迪": {
   "name": "温迪",
   "key": "Venti",
   "star": 5,
   "order": 21
  },
  "可莉": {
   "name": "可莉",
   "key": "Klee",
   "star": 5,
   "order": 22
  },
  "迪奥娜": {
   "name": "迪奥娜",
   "key": "Diona",
   "star": 4,
   "order": 23
  },
  "达达利亚": {
   "name": "达达利亚",
   "key": "Tartaglia",
   "star": 5,
   "order": 24
  },
  "辛焱": {
   "name": "辛焱",
   "key": "Xinyan",
   "star": 4,
   "order": 25
  },
  "钟离": {
   "name": "钟离",
   "key": "Zhongli",
   "star": 5,
   "order": 26
  },
  "阿贝多": {
   "name": "阿贝多",
   "key": "Albedo",
   "star": 5,
   "order": 27
  },
  "甘雨": {
   "name": "甘雨",
   "key": "Ganyu",
   "star": 5,
   "order": 28
  },
  "魈": {
   "name": "魈",
   "key": "Xiao",
   "star": 5,
   "order": 29
  },
  "胡桃": {
   "name": "胡桃",
   "key": "Hutao",
   "star": 5,
   "order": 30
  },
  "罗莎莉亚": {
   "name": "罗莎莉亚",
   "key": "Rosaria",
   "star": 4,
   "order": 31
  },
  "烟绯": {
   "name": "烟绯",
   "key": "Feiyan",
   "star": 4,
   "order": 32
  },
  "优菈": {
   "name": "优菈",
   "key": "Eula",
   "star": 5,
   "order": 33
  },
  "枫原万叶": {
   "name": "枫原万叶",
   "key": "Kazuha",
   "star": 5,
   "order": 34
  },
  "神里绫华": {
   "name": "神里绫华",
   "key": "Ayaka",
   "star": 5,
   "order": 35
  },
  "早柚": {
   "name": "早柚",
   "key": "Sayu",
   "star": 4,
   "order": 36
  },
  "宵宫": {
   "name": "宵宫",
   "key": "Yoimiya",
   "star": 5,
   "order": 37
  },
  "埃洛伊": {
   "name": "埃洛伊",
   "key": "Aloy",
   "star": 5,
   "order": 38
  },
  "九条裟罗": {
   "name": "九条裟罗",
   "key": "Sara",
   "star": 4,
   "order": 39
  },
  "雷电将军": {
   "name": "雷电将军",
   "key": "Shougun",
   "star": 5,
   "order": 40
  },
  "珊瑚宫心海": {
   "name": "珊瑚宫心海",
   "key": "Kokomi",
   "star": 5,
   "order": 41
  },
  "托马": {
   "name": "托马",
   "key": "Tohma",
   "star": 4,
   "order": 42
  },
  "五郎": {
   "name": "五郎",
   "key": "Gorou",
   "star": 4,
   "order": 43
  },
  "荒泷一斗": {
   "name": "荒泷一斗",
   "key": "Itto",
   "star": 5,
   "order": 44
  },
  "云堇": {
   "name": "云堇",
   "key": "Yunjin",
   "star": 4,
   "order": 45
  },
  "申鹤": {
   "name": "申鹤",
   "key": "Shenhe",
   "star": 5,
   "order": 46
  },
  "八重神子": {
   "name": "八重神子",
   "key": "Yae",
   "star": 5,
   "order": 47
  },
  "神里绫人": {
   "name": "神里绫人",
   "key": "Ayato",
   "star": 5,
   "order": 48
  },
  "夜兰": {
   "name": "夜兰",
   "key": "Yelan",
   "star": 5,
   "order": 49
  },
  "久岐忍": {
   "name": "久岐忍",
   "key": "Shinobu",
   "star": 4,
   "order": 50
  },
  "鹿野院平藏": {
   "name": "鹿野院平藏",
   "key": "Heizo",
   "star": 4,
   "order": 51
  },
  "柯莱": {
   "name": "柯莱",
   "key": "Collei",
   "star": 4,
   "order": 52
  },
  "提纳里": {
   "name": "提纳里",
   "key": "Tighnari",
   "star": 5,
   "order": 53
  },
  "多莉": {
   "name": "多莉",
   "key": "Dori",
   "star": 4,
   "order": 54
  },
  "坎蒂丝": {
   "name": "坎蒂丝",
   "key": "Candace",
   "star": 4,
   "order": 55
  },
  "赛诺": {
   "name": "赛诺",
   "key": "Cyno",
   "star": 5,
   "order": 56
  },
  "妮露": {
   "name": "妮露",
   "key": "Nilou",
   "star": 5,
   "order": 57
  },
  "纳西妲": {
   "name": "纳西妲",
   "key": "Nahida",
   "star": 5,
   "order": 58
  },
  "莱依拉": {
   "name": "莱依拉",
   "key": "Layla",
   "star": 4,
   "order": 59
  },
  "珐露珊": {
   "name": "珐露珊",
   "key": "Faruzan",
   "star": 4,
   "order": 60
  },
  "流浪者": {
   "name": "流浪者",
   "key": "Wanderer",
   "star": 5,
   "order": 61
  },
  "瑶瑶": {
   "name": "瑶瑶",
   "key": "Yaoyao",
   "star": 4,
   "order": 62
  },
  "艾尔海森": {
   "name": "艾尔海森",
   "key": "Alhatham",
   "star": 5,
   "order": 63
  },
  "迪希雅": {
   "name": "迪希雅",
   "key": "Dehya",
   "star": 5,
   "order": 64
  },
  "米卡": {
   "name": "米卡",
   "key": "Mika",
   "star": 4,
   "order": 65
  },
  "卡维": {
   "name": "卡维",
   "key": "Kaveh",
   "star": 4,
   "order": 66
  },
  "白术": {
   "name": "白术",
   "key": "Baizhuer",
   "star": 5,
   "order": 67
  },
  "绮良良": {
   "name": "绮良良",
   "key": "Momoka",
   "star": 4,
   "order": 68
  },
  "琳妮特": {
   "name": "琳妮特",
   "key": "Linette",
   "star": 4,
   "order": 69
  },
  "林尼": {
   "name": "林尼",
   "key": "Liney",
   "star": 5,
   "order": 70
  },
  "菲米尼": {
   "name": "菲米尼",
   "key": "Freminet",
   "star": 4,
   "order": 71
  },
  "那维莱特": {
   "name": "那维莱特",
   "key": "Neuvillette",
   "star": 5,
   "order": 72
  },
  "莱欧斯利": {
   "name": "莱欧斯利",
   "key": "Wriothesley",
   "star": 5,
   "order": 73
  },
  "夏洛蒂": {
   "name": "夏洛蒂",
   "key": "Charlotte",
   "star": 4,
   "order": 74,
   "alt": true
  },
  "芙宁娜": {
   "name": "芙宁娜",
   "key": "Furina",
   "star": 5,
   "order": 75
  },
  "娜维娅": {
   "name": "娜维娅",
   "key": "Navia",
   "star": 5,
   "order": 76
  },
  "夏沃蕾": {
   "name": "夏沃蕾",
   "key": "Chevreuse",
   "star": 4,
   "order": 77
  },
  "嘉明": {
   "name": "嘉明",
   "key": "Gaming",
   "star": 4,
   "order": 78
  },
  "闲云": {
   "name": "闲云",
   "key": "Liuyun",
   "star": 5,
   "order": 79
  },
  "千织": {
   "name": "千织",
   "key": "Chiori",
   "star": 5,
   "order": 80
  },
  "阿蕾奇诺": {
   "name": "阿蕾奇诺",
   "key": "Arlecchino",
   "star": 5,
   "order": 81
  },
  "赛索斯": {
   "name": "赛索斯",
   "key": "Sethos",
   "star": 4,
   "order": 82
  },
  "克洛琳德": {
   "name": "克洛琳德",
   "key": "Clorinde",
   "star": 5,
   "order": 83
  },
  "希格雯": {
   "name": "希格雯",
   "key": "Sigewinne",
   "star": 5,
   "order": 84
  },
  "艾梅莉埃": {
   "name": "艾梅莉埃",
   "key": "Emilie",
   "star": 5,
   "order": 85
  },
  "卡齐娜": {
   "name": "卡齐娜",
   "key": "Kachina",
   "star": 4,
   "order": 86
  },
  "玛拉妮": {
   "name": "玛拉妮",
   "key": "Mualani",
   "star": 5,
   "order": 87
  },
  "基尼奇": {
   "name": "基尼奇",
   "key": "Kinich",
   "star": 5,
   "order": 88
  },
  "希诺宁": {
   "name": "希诺宁",
   "key": "Xilonen",
   "star": 5,
   "order": 89
  },
  "欧洛伦": {
   "name": "欧洛伦",
   "key": "Olorun",
   "star": 4,
   "order": 90
  },
  "恰斯卡": {
   "name": "恰斯卡",
   "key": "Chasca",
   "star": 5,
   "order": 91
  },
  "茜特菈莉": {
   "name": "茜特菈莉",
   "key": "Citlali",
   "star": 5,
   "order": 92
  },
  "玛薇卡": {
   "name": "玛薇卡",
   "key": "Mavuika",
   "star": 5,
   "order": 93
  },
  "蓝砚": {
   "name": "蓝砚",
   "key": "Lanyan",
   "star": 4,
   "order": 94
  },
  "梦见月瑞希": {
   "name": "梦见月瑞希",
   "key": "Mizuki",
   "star": 5,
   "order": 95
  },
  "伊安珊": {
   "name": "伊安珊",
   "key": "Iansan",
   "star": 4,
   "order": 96
  },
  "瓦雷莎": {
   "name": "瓦雷莎",
   "key": "Varesa",
   "star": 5,
   "order": 97
  },
  "伊法": {
   "name": "伊法",
   "key": "Ifa",
   "star": 4,
   "order": 98
  },
  "爱可菲": {
   "name": "爱可菲",
   "key": "Escoffier",
   "star": 5,
   "order": 99
  },
  "塔利雅": {
   "name": "塔利雅",
   "key": "Dahlia",
   "star": 4,
   "order": 100
  },
  "丝柯克": {
   "name": "丝柯克",
   "key": "SkirkNew",
   "star": 5,
   "order": 101
  },
  "伊涅芙": {
   "name": "伊涅芙",
   "key": "Ineffa",
   "star": 5,
   "order": 102
  },
  "爱诺": {
   "name": "爱诺",
   "key": "Aino",
   "star": 4,
   "order": 103
  },
  "菈乌玛": {
   "name": "菈乌玛",
   "key": "Lauma",
   "star": 5,
   "order": 104
  },
  "菲林斯": {
   "name": "菲林斯",
   "key": "Flins",
   "star": 5,
   "order": 105
  },
  "奈芙尔": {
   "name": "奈芙尔",
   "key": "Nefer",
   "star": 5,
   "order": 106
  },
  "雅珂达": {
   "name": "雅珂达",
   "key": "Jahoda",
   "star": 4,
   "order": 107
  },
  "杜林": {
   "name": "杜林",
   "key": "Durin",
   "star": 5,
   "order": 108
  },
  "哥伦比娅": {
   "name": "哥伦比娅",
   "key": "Columbina",
   "star": 5,
   "order": 109
  },
  "叶洛亚": {
   "name": "叶洛亚",
   "key": "Illuga",
   "star": 4,
   "order": 110
  },
  "兹白": {
   "name": "兹白",
   "key": "Zibai",
   "star": 5,
   "order": 111
  },
  "法尔伽": {
   "name": "法尔伽",
   "key": "Varka",
   "star": 5,
   "order": 112
  },
  "莉奈娅": {
   "name": "莉奈娅",
   "key": "Linnea",
   "star": 5,
   "order": 113
  },
  "布伦妮": {
   "name": "布伦妮",
   "key": "Prune",
   "star": 4,
   "order": 114
  },
  "尼可": {
   "name": "尼可",
   "key": "Nicole",
   "star": 5,
   "order": 115
  },
  "洛恩": {
   "name": "洛恩",
   "key": "Lohen",
   "star": 5,
   "order": 116
  },
  "桑多涅": {
   "name": "桑多涅",
   "key": "MarionetteNew",
   "star": 5,
   "order": 117
  },
  "阿罗夏": {
   "name": "阿罗夏",
   "key": "Alyosha",
   "star": 4,
   "order": 118
  },
  "奥黛塔": {
   "name": "奥黛塔",
   "key": "Odette",
   "star": 5,
   "order": 119
  },
  "薇斯纳": {
   "name": "薇斯纳",
   "key": "Vesna",
   "star": 5,
   "order": 120
  },
  "沃雅妮莎": {
   "name": "沃雅妮莎",
   "key": "Vodyanitsa",
   "star": 5,
   "order": 121
  },
  "瓦列里": {
   "name": "瓦列里",
   "key": "Valeriy",
   "star": 4,
   "order": 122
  },
  "米提亚": {
   "name": "米提亚",
   "key": "Mitya",
   "star": 5,
   "order": 123
  },
  "达妮卡": {
   "name": "达妮卡",
   "key": "Danica",
   "star": 5,
   "order": 124
  },
  "安娜丝塔夏": {
   "name": "安娜丝塔夏",
   "key": "Anastasya",
   "star": 5,
   "order": 125
  },
  "青枰": {
   "name": "青枰",
   "key": "Qingping",
   "star": 4,
   "order": 126
  },
  "萍末": {
   "name": "萍末",
   "key": "Pingmo",
   "star": 5,
   "order": 127
  }
 }
};
