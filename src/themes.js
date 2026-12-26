/* Each theme contains presentation only. The 22 names follow the stable property
   order in game.js. Never put purchase prices, rent or movement rules here. */
const SIGA_THEMES = Object.freeze({
  classic: {label:'Кипр · классика', title:'Большие деньги, маленький остров'},
  food: {
    label:'Рестораны Лимасола', title:'Лимасол на вкус', icon:'🍽️', atlas:'0% 0%', tint:'#944b30',
    names:['Zorbas','Uluwatu','WAGMI Coffee','The Cookhouse','Columbia Pier','La Boca','MEZE Taverna','Karatello Tavern','Ousia Soulful Kitchen','Café Calma','Marina Breeze','Dionysus Mansion','Puesta Oyster Bar','Epsilon Resto Bar','Columbia Steak House','The Grill Room','Limanaki Seafood','Ristorante Locatelli','Beefbar','Sera by Ettore Botrini','Matsuhisa','NAMMOS'],
    chance:{0:['Вирусный ужин','Все хотят столик у тебя. Получи €150.'],9:['Парковка у ресторана','Заплати штраф €50.'],15:['Гастротур']},
    daily:{2:['Мезе на всю компанию','Заплати €40.'],3:['Свадебный банкет','Положи €100 в конверт.'],13:['Халлуми собственного производства','Получи €75.']}
  },
  night: {
    label:'Ночной Лимасол', title:'После заката', icon:'🍸', atlas:'100% 0%', tint:'#514379',
    names:['The Woodman','The Nags Head','Chesters','Sousami','Bordello Bar','Poe Bar','Library Bar','Dusty Munky','Mason Bar','Bar Du Soleil','Lapis Lazuli','Rumours','Maestro Live Stage','Maze Venue','7seas','Theama Venue','La Caleta','Guaba Beach Bar','Summer Breeze','Columbia Beach','The ONE Club','TZAR Night Club'],
    chance:{0:['Солдаут на вечеринке','Получи €150.'],3:['Следующая вечеринка','Передвинься на 3 клетки вперёд.'],15:['Бар-хоппинг']},
    daily:{2:['Коктейли на всех','Заплати €40.'],3:['День рождения в клубе','Заплати €100.'],13:['Удачная тематическая вечеринка','Получи €75.']}
  },
  coffee: {
    label:'Кофейни Лимасола', title:'Фреддо и миллионы', icon:'☕', atlas:'0% 100%', tint:'#79533b',
    names:['Coffee Berry','Coffee Island','Mikel Coffee','Costa Coffee',"Gloria Jean’s",'Starbucks','La Croissanterie','Dune Coffee',"Angel’s Cup",'Uluwatu','WAGMI Coffee','Comfy','Natives','Jam Limassol','The Cookhouse','Stoa Urban Kitchen','The Shopkeeper & Co','Caffè Nero Marina','PAUL Limassol Marina','Columbia Pier','Café Calma','Colors Café'],
    chance:{0:['Фреддо стал вирусным','Получи €150.'],3:['Ещё один эспрессо','Передвинься на 3 клетки вперёд.'],15:['Кофейный тур']},
    daily:{2:['Кофе всему офису','Заплати €40.'],3:['Кофемашина капризничает','Заплати €100.'],13:['Продажа фирменных зёрен','Получи €75.']}
  },
  fast: {
    label:'Фастфуд Лимасола', title:'Сувлаки-империя', icon:'🍔', atlas:'100% 100%', tint:'#bd6427',
    names:['Yiamas Kebab Grill House','Thymari','Derlicious','Rosemary','Sterna','Tylichto','JUST. Shawarma','Chicktopus',"McDonald’s",'KFC','Burger King',"Domino’s Pizza",'Pizza Hut',"Papa John’s",'Taco Bell','Mad Burger','Fama E Gusto',"Smash ’N’ Stack","Blinky’s",'NOSH','Hungry Angry','The Fat Bull Co.'],
    chance:{0:['Бургер дня','Очередь до соседней улицы. Получи €150.'],3:['Доставка без пробок','Передвинься на 3 клетки вперёд.'],15:['Срочный заказ']},
    daily:{2:['Шаурма с друзьями','Заплати €40.'],3:['Заказ на всю вечеринку','Заплати €100.'],13:['Секретный соус','Получи €75.']}
  }
});
