// No-cursing switch (Settings, "Cursing"; saved as sel.curse, on unless switched off). Off: no curse is heard or shown, in any language, for this player only.
// A.clean.ok(text)    false when cursing is off and the text holds a curse
// A.clean.list(array) the same list without the lines that curse (strings, or [question, answer] pairs). The same list object comes back every time, so callers may compare it
// A.clean.tag()       '' or '#': callers add it to the key of a shuffled deck, so that no old line is left in it after the switch
// Every place that picks a line filters with list() before it looks for a voice, so the same man says something else he recorded; every place that shows or plays one asks ok() again.
// Kept on the clean side, because it is for children: damn, hell, bloody, and God, Jesus or the Lord as an exclamation count as curses. Blimey, crikey, heck, blast do not.
// A new line with a new kind of curse: add the word below. Test: build/no-cursing/test/scan.js.
window.AH=window.AH||{};
(function(A){'use strict';
const W=s=>'(?<![\\p{L}\\p{M}])(?:'+s+')(?![\\p{L}\\p{M}])'; // whole words, in any alphabet
const BAD=new RegExp([
 // English
 'fuck','shit','bitch','bastard','damn','bollock','bugger','wank','jesus','unass','suck on','holy mother','jacksie','goddam','arsehole','asshole','\\p{L}+[- ]?assed',
 W("(?:dumb|smart|jack|bad|hard|fat|lazy|sorry|big|kick|candy)?-?ass(?:es)?|arses?|hells?|hellholes?|blood(?:y|iest)|bluddy|bleedin'?|bleeding (?:eighty|\\p{L}+ing|hell)|christ|god|gawd|good lord|oh lor'?|lord|(?:who|what|where|why|how|like) the devil|knackered|rooted|duw|craps?|crappy|piss(?:ed|ing|er|es)?|pricks?|(?<!(?:ist|zu|so|sehr) )dick|dicks|dickheads?|cocks?|balls|tits?|sods?|sodding|sod-all|screw(?:ed)? (?:you|him|this|that|it|em|them|up)|whores?|sluts?|turds?|suck(?:s|ed)|friggin'?|frigging|effing|bullsh\\p{L}*"),
 // German
 'schei(?:ß|ss)','verdamm','verfluch','(?<!m)arsch','ärsche','schwein','hurens','wichs','mistkerl','drecks(?!ch)','herrgott','kruzi',"halt's maul",'saukerl','sauhund','miststück','dreckskerl',
 W('mist|gott|gottes|teufel|hölle|fick\\p{L}*|kacke|pisse|(?:du|die|der|drecks|diese) sau|drecksau|säue|mistding|leck mich|hure|bastarde?'),
 // Russian
 'твою мать','мать честная','мать твою','хуй','хуё','хуе','пизд','дерьм','говн','сволоч','мраз','ублюд','зараза','проклят','чёрт','черт(?![её]ж)','дьявол','господи','сранн','засран',
 W('бля\\p{L}*|сук[аиу]|сучи\\p{L}*|жоп\\p{L}*|гад(?:ы|а|ина|ины|ов|у)?|хрен\\p{L}*|боже|бог(?:а|у)?|ёб\\p{L}*|еб\\p{L}*|задниц\\p{L}*|падл\\p{L}*|скотин\\p{L}*|мать их|мать его|мать е[её]|мать вашу'),
 // Vietnamese
 'mẹ kiếp','mẹ nó','trời ơi','khốn','chết tiệt','chó chết','chó má','trời đánh','chết mẹ','bỏ mẹ',W('đù|đụ|địt|đéo|tiên sư\\p{L}*|bố mày|mẹ mày|con mẹ|cứt|đồ chó|thằng chó|lũ chó|bọn chó|quân chó'),
 // Japanese
 'くそ','クソ','糞','畜生','ちくしょう','ちきしょう','野郎','貴様','地獄'
].join('|'),'iu');
const memo=new Map(),lists=new WeakMap();
const bad=t=>{if(!t)return false;let b=memo.get(t);if(b===undefined){if(memo.size>9000)memo.clear();memo.set(t,b=BAD.test(String(t).normalize('NFC')))}return b};
const on=()=>!!(A.sel&&A.sel.curse===false); // on = curses are taken out
const good=x=>Array.isArray(x)?x.every(good):!bad(x&&x.text!==undefined?x.text:x)&&!(A.clean.more&&A.clean.more(x));
A.clean={on,bad,ok:t=>!on()||!bad(t),tag:()=>on()?'#':'',
 list(a){if(!a||!on())return a;const c=lists.get(a);if(c&&c.n===a.length)return c.l;const l=a.filter(good);lists.set(a,{n:a.length,l});return l}};
})(window.AH);
