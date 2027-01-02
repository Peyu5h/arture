# the colour each icon is first seen in
B,R_,G,Y,V,P,O,T,N='#2f6bff','#ff4a2e','#14b26b','#ffb400','#7a45ff','#ff5c9a','#ff7a1a','#12aebd','#23262f'
OF={Y:'bell,star,lightning bolt,coin,trophy,crown,light bulb,sun,smiling face,medal,rupee coin,moon and stars,hourglass,key,at sign,folder,megaphone,storefront',
 R_:'heart,target with arrow,gift box,map pin,play button,alarm clock,sale badge,exclamation mark,cross mark,heartbeat,balloon,location map,car,rocket,bin',
 G:'shield check,leaf,dollar coin,check mark circle,check mark,growth chart,battery,plus sign,wallet,calendar',
 V:'chat bubble,headphones,game controller,music note,puzzle piece,graduation cap,bar chart,question mark,robot,atom,microphone',
 P:'flower,ribbon bow,ice cream,birthday cake,party popper,diamond,shopping bag,handbag,picture,umbrella',
 O:'fire,pencil,price tag,coffee cup,camera,suitcase,delivery truck,open book,paint palette,dumbbell',
 T:'globe,cloud upload,cloud download,rain cloud,snowflake,capsule pill,pie chart,tooth,eye,shopping cart,clipboard',
 N:'gear,padlock'}
def of(name): return next((c for c,l in OF.items() if name in l.split(',')), B)
