window.DECKS = window.DECKS || {};
(function (D) {
  // Items are separated by "|" or a new line; the two halves of a pair by "~".
  function list(s) {
    return s.split(/[|\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function pairs(s) {
    return list(s).map(function (x) { return x.split("~").map(function (y) { return y.trim(); }); });
  }

  D.headsup = {
    "Christmas Films": list(`Home Alone|Elf|The Polar Express|The Grinch|Love Actually|Die Hard|The Holiday|Klaus|Bad Santa|Gremlins
      Miracle on 34th Street|It's a Wonderful Life|Jingle All the Way|The Santa Clause|Fred Claus|Arthur Christmas|Four Christmases|Krampus|Scrooged|White Christmas
      A Christmas Story|A Christmas Carol|Home Alone 2|Violent Night|Last Christmas|The Snowman|Noelle|Deck the Halls|Christmas Vacation|The Family Stone
      The Princess Switch|A Christmas Prince|Falling for Christmas|Red One|Spirited|Jingle Jangle|The Christmas Chronicles|Edward Scissorhands|Muppet Christmas Carol|A Bad Moms Christmas
      Nightmare Before Christmas|Black Christmas|Nativity!|Office Christmas Party|Holiday Inn|Single All the Way|Happiest Season|Jack Frost|Surviving Christmas|Batman Returns|Rise of the Guardians|Daddy's Home 2`),
    "Christmas Songs": list(`Jingle Bells|Silent Night|All I Want for Christmas|Last Christmas (Wham!)|Rudolph the Reindeer|Frosty the Snowman|Let It Snow|Feliz Navidad|Santa Baby|Jingle Bell Rock
      Deck the Halls (carol)|Joy to the World|Away in a Manger|The Little Drummer Boy|Twelve Days of Christmas|We Wish You a Merry Xmas|O Holy Night|Winter Wonderland|Blue Christmas|Sleigh Ride
      Do They Know It's Xmas?|Fairytale of New York|Driving Home for Christmas|Mistletoe|Underneath the Tree|Santa Tell Me|Baby, It's Cold Outside|Hark! The Herald Angels|O Christmas Tree|O Come All Ye Faithful
      Wonderful Christmastime|Merry Xmas Everybody|Step into Christmas|Santa Claus Is Coming|Here Comes Santa Claus|The First Noel|We Three Kings|Good King Wenceslas|Carol of the Bells|Mary's Boy Child
      Do You Hear What I Hear?|Rockin' Around the Tree|Holly Jolly Christmas|I Saw Mommy Kissing Santa|Up on the Housetop|Run Rudolph Run|The Chipmunk Song|Ding Dong Merrily|Little Donkey|Snowman (Sia)|You're a Mean One|Happy Xmas (War Is Over)`),
    "Santa's Workshop": list(`Santa Claus|Mrs Claus|Rudolph|An elf|Elf on the Shelf|The naughty list|The North Pole|Sleigh|Reindeer|Sack of presents
      Wrapping paper|Sellotape|Candy cane|Christmas stocking|Christmas tree|Tinsel|Bauble|Fairy lights|Chimney|Lump of coal
      Snowman|Snow globe|Gingerbread man|Gingerbread house|Mistletoe sprig|Wreath|Advent calendar|Christmas cracker|Paper crown|Christmas card
      Christmas jumper|Nutcracker|Teddy bear|Toy train|Rocking horse|Jack-in-the-box|Letter to Santa|Secret Santa|Carol singers|Three Wise Men
      Baby Jesus|Angel Gabriel|Jack Frost's fingers|Ghost of Christmas Past|Ebenezer Scrooge|Tiny Tim|Sleigh bells|Tree topper star|Gift bow|Milk and cookies|Carrot for the reindeer|Santa's beard|Boxing Day|Christmas Eve`),
    "Act It Out": list(`Brushing your teeth|Swimming|Riding a horse|Changing a nappy|Walking a huge dog|Taking a selfie|Ironing a shirt|Milking a cow|Skiing|Ice skating
      Building a snowman|Wrapping a present|Decorating a tree|Sledging|Throwing a snowball|Pulling a cracker|Carving a turkey|Boxing|Bowling|Playing the drums
      Playing the violin|Conducting an orchestra|Fishing|Surfing|Weightlifting|Yoga|Skipping rope|Hula hooping|Climbing a ladder|Rowing a boat
      Driving a bus|Shaving|Putting on tights|Eating spaghetti|Peeling a banana|Chopping onions|Sneezing|Sleepwalking|Being chased by a bee|Walking a tightrope
      Stuck in a lift|Slipping on ice|Doing the washing up|Vacuuming|Trying to stay awake|Moonwalking|Flossing (the dance)|Breakdancing|Tango dancing|Proposing marriage|Parallel parking|Painting a ceiling|Unblocking a toilet|Opening a tight jar`),
    "Superstars": list(`Beyoncé|Taylor Swift|Rihanna|Michael Jackson|Elvis Presley|Madonna|Lady Gaga|Adele|Ed Sheeran|Drake
      Mariah Carey|Michael Bublé|Elton John|Freddie Mercury|Dolly Parton|Cher|Britney Spears|Justin Bieber|Harry Styles|Ariana Grande
      Cristiano Ronaldo|Lionel Messi|Serena Williams|Usain Bolt|David Beckham|Tiger Woods|LeBron James|Muhammad Ali|Lewis Hamilton|Simone Biles
      Tom Cruise|Leonardo DiCaprio|Brad Pitt|Will Smith|Dwayne Johnson|Jennifer Lopez|Julia Roberts|Marilyn Monroe|Zendaya|Ryan Reynolds
      Oprah Winfrey|Kim Kardashian|Barack Obama|Queen Elizabeth II|Albert Einstein|Cleopatra|Shakespeare|Napoleon|Nelson Mandela|Gordon Ramsay|Elon Musk|Snoop Dogg|Bob Marley|Mr Beast`),
    "Blockbusters": list(`Titanic|Avatar|Jaws|Jurassic Park|Star Wars|The Lion King|Frozen|Toy Story|Finding Nemo|Shrek
      The Matrix|Gladiator|Harry Potter|The Lord of the Rings|Pirates of the Caribbean|Spider-Man|Batman|Black Panther|The Avengers|Iron Man
      Barbie|Oppenheimer|Top Gun|Mission: Impossible|James Bond|Fast & Furious|Transformers|King Kong|Godzilla|Ghostbusters
      Back to the Future|E.T.|Indiana Jones|Rocky|The Terminator|Forrest Gump|Mean Girls|Dirty Dancing|Grease|Mamma Mia!
      The Wizard of Oz|Mary Poppins|The Sound of Music|Moana|Aladdin|Beauty and the Beast|Inside Out|Up|Despicable Me|Kung Fu Panda|Inception|The Hunger Games|Twilight|Legally Blonde|Men in Black`),
    "Animals": list(`Penguin|Polar bear|Turkey|Robin|Donkey|Camel|Owl|Elephant|Giraffe|Lion
      Tiger|Gorilla|Monkey|Sloth|Kangaroo|Koala|Panda|Crocodile|Snake|Frog
      Octopus|Shark|Dolphin|Whale|Jellyfish|Crab|Lobster|Seahorse|Goldfish|Pufferfish
      Chicken|Duck|Peacock|Flamingo|Parrot|Eagle|Ostrich|Pigeon|Bat|Butterfly
      Spider|Scorpion|Bumblebee|Snail|Hedgehog|Squirrel|Rabbit|Hamster|Skunk|Llama|Rhinoceros|Hippopotamus|Zebra|Meerkat|Chameleon|Walrus`),
    "Accents & Impressions": list(`Darth Vader|Yoda|Gollum|Homer Simpson|SpongeBob SquarePants|Mickey Mouse|Donald Duck|Scooby-Doo|Kermit the Frog|Cookie Monster
      Borat|Dracula|A pirate|A cowboy|A robot|A zombie|A wicked witch|A posh British butler|The King of England|A French chef
      An Italian grandma|A Russian spy|A Scottish warrior|An Irish storyteller|An Aussie surfer|A New York taxi driver|A Texan rancher|A Jamaican DJ|A Swedish pop star|A German scientist
      Arnold Schwarzenegger|Sylvester Stallone|Morgan Freeman|Donald Trump|David Attenborough|Christopher Walken|Matthew McConaughey|Austin Powers|Shrek's best mate Donkey|Buzz Lightyear
      Olaf|Santa on helium|A tired shopping-mall elf|A sat nav|A sports commentator|A film trailer voice|A flight attendant|A crying baby|A Valley girl|An opera singer|A drill sergeant|An evil villain|A yoga teacher|A game show host|A Minion`),
    "Food & Drink": list(`Roast turkey|Mince pie|Christmas pudding|Brussels sprouts|Pigs in blankets|Cranberry sauce|Gravy|Stuffing|Roast potatoes|Eggnog
      Mulled wine|Hot chocolate|Marshmallow|Yule log|Panettone|Fruitcake|Champagne|Prosecco|Chocolate coin|Cheeseboard
      Pizza|Spaghetti|Sushi|Taco|Hot dog|Burger|French fries|Pancakes|Ice cream|Popcorn
      Doughnut|Croissant|Garlic bread|Banana|Pineapple|Watermelon|Avocado toast|Boiled egg|Peanut butter|Fondue
      Bubble tea|Espresso|Milkshake|Margarita|Tequila shot|Candyfloss|Curry|Ramen|Lasagne|Kebab|Chewing gum|Chilli pepper|Birthday cake|Oysters`),
    "TV Shows": list(`Friends|The Simpsons|Game of Thrones|Stranger Things|Breaking Bad|The Office|Squid Game|The Crown|Bridgerton|Peaky Blinders
      Doctor Who|Sherlock|Downton Abbey|Black Mirror|Wednesday|Money Heist|The Walking Dead|Lost|Grey's Anatomy|House of the Dragon
      Family Guy|South Park|Rick and Morty|Peppa Pig|Bluey|Paw Patrol|Sesame Street|Pokémon|Teletubbies|Tom and Jerry
      Love Island|Big Brother|MasterChef|The Great Bake Off|Dancing with the Stars|The X Factor|Got Talent|The Voice|Survivor|The Traitors
      Baywatch|The Big Bang Theory|How I Met Your Mother|Sex and the City|Gossip Girl|Emily in Paris|Succession|The White Lotus|Ted Lasso|The Last of Us|Mr Bean|Top Gear|Suits|Seinfeld|The Bear`)
  };

  D.charades = list(`Untangling fairy lights|Santa stuck in a chimney|Building a wonky snowman|Pulling a cracker with Grandma|Hiding a terrible present
    Wrapping a bicycle|Running out of sticky tape|Falling asleep after dinner|Carving a tough turkey|Kissing under the mistletoe
    Feeding the reindeer|Putting the star on the tree|The tree falling over|Slipping on an icy path|Losing a snowball fight
    Snowflake landing on your tongue|Singing carols out of tune|Peeking at presents early|Shaking a mystery present|Itchy Christmas jumper
    Eating a Brussels sprout you hate|Setting fire to the pudding|An elf on a tea break|Rudolph's nose won't turn off|A nutcracker coming to life
    Melting snowman|Licking a frozen lamp post|Last-minute Christmas shopping|Carrying too many shopping bags|Regifting a candle
    Opening an advent calendar|Writing a letter to Santa|Pretending to love a gift|Driving a sleigh|Assembling a toy with no manual
    Bursting out of your trousers|Santa on a diet|Dancing at the office party|Posting Christmas cards|Icing a gingerbread house
    Making a snow angel|Skiing out of control|Ice skating for the first time|Stepping on a toy brick|New Year's Eve countdown
    Searching for the TV remote|Walking into a spider web|Being pulled along by a dog|Missing the bus|Phone falling in the toilet
    Trying to swat a fly|Changing a duvet cover|Opening a stubborn jar|Sneaking in late at night|Burning your tongue
    Chopping an onion|Eating a very hot chilli|Threading a needle|Flat-pack furniture disaster|Stuck in a revolving door
    Taking the perfect selfie|Crying at a sad film|Trying on tight jeans|Getting chewing gum in hair|Hailing a taxi in the rain
    Umbrella blown inside out|Holding in a sneeze|Waking up late for work|Bungee jumping|Scuba diving
    Sumo wrestling|Archery|Pole vaulting|Synchronised swimming|Karate chop
    Fencing|Tug of war|Limbo dancing|Bull riding|Sinking in quicksand
    Titanic|Jaws|King Kong|The Lion King|Home Alone
    Frozen|Dirty Dancing|Spider-Man|The Karate Kid|Mary Poppins
    Harry Potter|Jurassic Park|Rocky|Star Wars|Ghostbusters
    Edward Scissorhands|Finding Nemo|The Matrix|Elf|The Polar Express
    Penguin|Kangaroo|Chicken laying an egg|Sloth|Elephant
    Cat chasing a laser|Angry goose|Lobster|Gorilla|Flamingo
    Peacock showing off|Snake|Crab|Bear waking up in spring|Dog shaking off water
    Dentist|Traffic warden|Hairdresser|Magician|Lifeguard
    Window cleaner|Surgeon|Astronaut|Lion tamer|Wedding photographer
    Orchestra conductor|Ballet dancer|Waiter with too many plates|Airport security guard|Tattoo artist
    Plumber|Sushi chef|Mime artist|Fortune teller|Bomb disposal expert
    Shopping mall Santa|Snowplough driver|Beekeeper|Robot running out of battery|Zombie at a disco`);

  D.draw = list(`Snowman|Christmas tree|Santa|Reindeer|Sleigh|Candy cane|Stocking|Bauble|Wreath|Gingerbread man
    Gingerbread house|Present|Snowflake|Fairy lights|Christmas pudding|Turkey dinner|Cracker|Paper crown|Mistletoe|Holly
    Chimney|Fireplace|Elf|Elf hat|Santa's boot|Naughty list|North Pole|Igloo|Penguin in a scarf|Snow globe
    Advent calendar|Nutcracker|Angel|Tree topper|Jingle bell|Carol singers|Christmas jumper|Mince pie|Hot chocolate|Marshmallow
    Snowball fight|Ice skates|Skis|Sledge|Ski lift|Mittens|Woolly hat|Earmuffs|Icicle|Polar bear
    Three Wise Men|Stable|Camel|Letter to Santa|Toy train|Teddy bear|Rocking horse|Wrapping paper|Christmas card|Drummer boy
    Robin|Snowplough|Sprouts|Yule log|Melting snowman|Santa on a beach
    Banana|Pineapple|Pizza|Ice cream cone|Hamburger|Cupcake|Fried egg|Sushi|Popcorn|Teapot
    Elephant|Giraffe|Octopus|Snail|Butterfly|Spider|Hedgehog|Shark|Flamingo|Kangaroo
    Crocodile|Owl|Jellyfish|Dinosaur|Unicorn|Dragon|Mermaid|Ghost|Vampire|Robot
    Alien|Pirate|Ninja|Astronaut|Knight|Wizard|Superhero|Clown|Mummy|Zombie
    Lighthouse|Castle|Pyramid|Eiffel Tower|Windmill|Treehouse|Volcano|Island|Waterfall|Rainbow
    Tornado|Lightning|Campfire|Tent|Cactus|Sunflower|Mushroom|Palm tree|Moon|Shooting star
    Rocket|Helicopter|Submarine|Hot air balloon|Skateboard|Tractor|Pirate ship|Bicycle|Traffic light|Roller coaster
    Guitar|Drum kit|Piano|Microphone|Headphones|Camera|Umbrella|Glasses|Key|Ladder
    Scissors|Toilet|Bathtub|Alarm clock|Light bulb|Magnet|Anchor|Treasure map|Birthday cake|Balloon
    Sleepwalking|Hangover|Traffic jam|Wedding|Haircut|Sunburn|Tug of war|Karaoke|Hide and seek|First kiss`);

  D.phrases = list(`Jingle all the way|Ho ho ho|Silent night|White Christmas|Merry and bright|Bah humbug|Naughty or nice|Secret Santa|Deck the halls|Under the mistletoe
    Santa's little helper|Peace on Earth|Let it snow|Wrapping paper|Christmas Eve|Boxing Day|Partridge in a pear tree|Five gold rings|Red-nosed reindeer|Walking in the air
    Stocking filler|Advent calendar|Last-minute shopping|Pigs in blankets|Turkey sandwich|Christmas cracker joke|Ugly Christmas jumper|Down the chimney|Tis the season|Dashing through the snow
    Snowed in|Snowball effect|Tip of the iceberg|Break the ice|Cold turkey|Cold feet|Walking on thin ice|New Year's resolution|Auld Lang Syne|Happy New Year
    The more the merrier|Good tidings|Figgy pudding|Gingerbread house|Batteries not included|Keep the receipt|Lump of coal|Wise men|Office party|Mulled wine
    Winter wonderland|Sleigh bells|Elf on the shelf|Season's greetings|Leftovers|Regifting
    Piece of cake|Spill the beans|Raining cats and dogs|Bite the bullet|Hit the road|Under the weather|Couch potato|Night owl|Early bird|Once in a blue moon
    Butterflies in your stomach|Elephant in the room|Let the cat out of the bag|When pigs fly|Wild goose chase|Hold your horses|Bull in a china shop|Black sheep|Copycat|Monkey business
    Cherry on top|Big cheese|Bring home the bacon|Cool as a cucumber|Go bananas|Hot potato|In a nutshell|Easy peasy|Sweet tooth|Food coma
    Break a leg|Cost an arm and a leg|Cold shoulder|Pull my leg|Head over heels|Keep your chin up|Fingers crossed|Butterfingers|Sweaty palms|Bad hair day
    Beauty sleep|Beginner's luck|Better late than never|Blast from the past|Blind date|Third wheel|Love at first sight|Happily ever after|Best man|Party animal
    Life of the party|Dance floor|Last orders|Hangover cure|Sing in the shower|Air guitar|Mic drop|One-hit wonder|Stage fright|Standing ovation
    Midnight snack|Takeaway pizza|All you can eat|Happy hour|Coffee break|Tea bag|Popcorn|Chocolate fountain|Ice cream van|Washing up
    Group chat|Low battery|Wrong number|Airplane mode|Going viral|Screen time|Password reset|Lost luggage|Window seat|Road trip
    Are we there yet|Traffic jam|Parking ticket|Flat tyre|Back seat driver|Tourist trap|Passport photo|Sunburn|Skinny dipping|Message in a bottle
    Paper cut|Bubble wrap|Garden gnome|Rubber duck|Whoopee cushion|Lost property|Crystal ball|Magic carpet|Treasure hunt|Haunted house
    Rock paper scissors|Musical chairs|Pass the parcel|Truth or dare|Photo finish|Own goal|Game over|Good sport|Extra time|Bed head
    Snooze button|Power nap|Monday morning|Weekend plans|Lottery ticket|Piggy bank`);

  D.codenames = list(`SANTA|SLEIGH|STAR|ANGEL|CAROL|HOLLY|IVY|BELL|STOCKING|CRACKER
    TURKEY|PUDDING|TREE|BAUBLE|TINSEL|ELF|SNOWMAN|REINDEER|CHIMNEY|GIFT
    BOW|RIBBON|CANDLE|WREATH|MISTLETOE|FROST|ICE|SNOW|GLOBE|ADVENT
    STABLE|MANGER|MYRRH|GOLD|SHEPHERD|DRUMMER|PARTRIDGE|ROBIN|NUTCRACKER|GINGER
    CLAUS|COAL|POLE|WORKSHOP|LIST|PRESENT|FAIRY|GRINCH|SCROOGE|MITTEN
    SLEDGE|CRANBERRY|SPROUT|EGGNOG|DECEMBER|TOY|SACK|JUMPER
    BANK|BAT|BARK|BOLT|BAND|BAR|BASS|BEAM|BEAR|BED
    BERRY|BILL|BLOCK|BOARD|BOND|BOOT|BOTTLE|BOX|BRIDGE|BRUSH
    BUG|BUTTON|CABLE|CALF|CAP|CAPITAL|CARD|CASINO|CAST|CASTLE
    CELL|CHAIN|CHAIR|CHANGE|CHARGE|CHECK|CHEST|CHICK|CHINA|CHIP
    CHURCH|CIRCLE|CLIFF|CLOAK|CLUB|CODE|COLD|COMIC|COMPOUND|CONCERT
    CONTRACT|COOK|COPPER|COURT|COVER|CRANE|CRASH|CROSS|CROWN|CYCLE
    DATE|DECK|DIAMOND|DICE|DINOSAUR|DOCTOR|DRAFT|DRAGON|DRESS|DRILL
    DRONE|DROP|DUCK|DWARF|EAGLE|EGYPT|ENGINE|EYE|FACE|FAIR
    FALL|FAN|FENCE|FIELD|FIGHTER|FILE|FILM|FIRE|FISH|FLUTE
    FLY|FOOT|FORCE|FOREST|FORK|GAME|GAS|GHOST|GIANT|GLASS
    GLOVE|GRACE|GREEN|GROUND|HAM|HAND|HAWK|HEAD|HEART|HOOK
    HORN|HORSE|HOTEL|IRON|JACK|JAM|JET|JUPITER|KEY|KID
    KING|KIWI|KNIGHT|KNOT|LAB|LAP|LASER|LEAD|LEMON|LIGHT
    LINE|LINK|LION|LOCK|LOG|MAIL|MAPLE|MARCH|MASS|MATCH
    MERCURY|MINE|MINT|MODEL|MOLE|MOON|MOUSE|MOUTH|MUG|NAIL
    NEEDLE|NET|NIGHT|NOTE|NOVEL|NURSE|NUT|OIL|OLIVE|OPERA
    ORANGE|ORGAN|PALM|PAN|PAPER|PARK|PART|PASS|PASTE|PENGUIN
    PHOENIX|PIANO|PILOT|PIPE|PIRATE|PITCH|PLATE|PLAY|PLOT|POINT
    POOL|PORT|POST|POUND|PUMP|PUPIL|QUEEN|RACKET|RING|ROCK
    ROOT|ROSE|ROUND|ROW|RULER|SCALE|SCREEN|SEAL|SHADOW|SHARK
    SHIP|SHOT|SINK|SLIP|SOUL|SPACE|SPELL|SPIDER|SPIKE|SPRING
    SPY|SQUARE|STAFF|STICK|STRAW|STRIKE|SUIT|SWING|SWITCH|TABLE
    TABLET|TAP|TEMPLE|TIE|TOAST|TORCH|TRACK|TRAIN|TRIP|TRUNK
    TUBE|VACUUM|WATCH|WAVE|WEB|WELL|WHALE|WHIP|WITCH|YARD`);

  D.wavelength = pairs(`Naughty~Nice|Bad present~Great present|Scrooge~Santa|Worst Christmas film~Best Christmas film|Bad Christmas song~Great Christmas song
    Skip it at dinner~Pile it on the plate|Cheap stocking filler~Luxury gift|Tacky decoration~Classy decoration|Gift for a baby~Gift for a grandparent|Not at all festive~Extremely festive
    Easy to wrap~Impossible to wrap|Fine to regift~Never regift this|Boring party game~Brilliant party game|Quiet night in~Wild Christmas party|Bad cracker prize~Good cracker prize
    Summer thing~Winter thing|Melts instantly~Never melts|Job for an elf~Job for Santa|Minor family row~Christmas is ruined|Ugly jumper~Stylish jumper
    Fits in a stocking~Needs its own sleigh|Too early for Christmas~Too late for Christmas|Starter~Dessert|Would wake the kids~Silent as snow|Bad excuse to leave~Perfect excuse to leave
    Terrible Santa~Perfect Santa|Bad office party idea~Good office party idea|Weak resolution~Life-changing resolution|Romantic gift~Practical gift|Only kids love it~Only adults love it
    Rubbish leftover~Delicious leftover|Bad thing to deep-fry~Good thing to deep-fry|Not a Christmas film~Totally a Christmas film|Awful with gravy~Amazing with gravy|Bad reindeer name~Good reindeer name|Mild hangover~Never drinking again
    Hot~Cold|Soft~Hard|Smells bad~Smells good|Quiet~Loud|Useless~Useful
    Underrated~Overrated|Cheap~Expensive|Boring~Exciting|Rough~Smooth|Tiny~Enormous
    Slow~Fast|Safe~Dangerous|Common~Rare|Light~Heavy|Old-fashioned~Modern
    Bad pet~Good pet|Harmless animal~Deadly animal|Ugly animal~Beautiful animal|Bad first date~Good first date|Turn-off~Turn-on
    Red flag~Green flag|Forgivable~Unforgivable|Not a sandwich~Definitely a sandwich|Unhealthy~Healthy|Snack~Meal
    Mild~Spicy|Bad pizza topping~Good pizza topping|Bad hangover food~Good hangover food|Dry~Wet|Eat with hands~Eat with cutlery
    Easy to spell~Hard to spell|Easy job~Hard job|Badly paid~Well paid|Hero~Villain|Bad superpower~Great superpower
    Flop~Blockbuster|Bad singer~Great singer|Guilty pleasure~Proud of it|Forgettable~Iconic|Not famous~World famous
    Introvert activity~Extrovert activity|Relaxing~Stressful|Casual~Formal|Cat person~Dog person|Morning thing~Night thing
    Waste of time~Time well spent|Talent~Skill|Fact~Opinion|Bad advice~Good advice|Normal to own two~Weird to own two
    Fine to say to boss~Get fired|Not scary~Terrifying|Unlucky~Lucky|Cute~Creepy|Not funny~Hilarious
    Bad tattoo~Good tattoo|Bad karaoke song~Good karaoke song|Fine in public~Only in private|Needs no practice~Takes a lifetime|Useless in the wild~Vital in the wild|Temporary~Permanent`);

  D.five = list(`reindeer|Christmas films|Christmas songs|things on a Christmas dinner plate|things you hang on a Christmas tree
    things that are red and green|gifts nobody wants|things found in a stocking|characters in the Nativity story|things Santa says or does
    excuses for a late present|things you can build with snow|winter sports|Christmas desserts|things inside a cracker
    clothes you wear in the snow|smells that remind you of Christmas|things elves do all day|reasons to be on the naughty list|gifts for someone you barely know
    things you argue about at Christmas|places Santa could get stuck|words that rhyme with snow|words that rhyme with sleigh|names for a snowman
    things to do under the mistletoe|drinks served at a Christmas party|things that jingle|things you put on a snowman|toys every child wanted
    ways to use leftover turkey|New Year's resolutions people break|things you shout at midnight on New Year's Eve|countries where it snows|countries that are hot at Christmas
    things you can roast|gifts from The Twelve Days of Christmas|party games|things that go wrong on Christmas Day|jobs Santa could do in summer
    things you would find at the North Pole|singers with a Christmas song|things that sparkle|ways to hide a present|things you forget to buy before Christmas
    things you say when you hate a gift|things an elf might complain about
    pizza toppings|ice cream flavours|things you eat with your hands|foods that are yellow|fruits with a stone
    kinds of cheese|cocktails|breakfast foods|smelly foods|things you put in a sandwich
    kinds of pasta|animals with stripes|animals that lay eggs|animals that live in the sea|farm animals
    dog breeds|animals you would not want as a pet|birds that cannot fly|insects|things that are sticky
    things that are round|things with wheels|things you plug in|things you find in a bathroom|things in a handbag
    things you lose all the time|things you do before bed|things you do in the shower|reasons to be late for work|things you should never say to your boss
    things you should never say on a first date|chat-up lines|reasons to break up with someone|things you hide when guests come over|bad habits
    things that make you sneeze|things that keep you awake|things people lie about|things you do when nobody is watching|dance moves
    superheroes|Disney films|James Bond actors|Harry Potter characters|films with a number in the title
    TV cooking shows|animated characters|famous Michaels|famous Toms|boy bands
    songs with a colour in the title|musical instruments|sports played with a ball|Olympic sports|football clubs
    capital cities|countries starting with S|islands|languages|European rivers
    planets|car brands|clothing brands|phone apps|social media sites
    board games|card games|video games|jobs that need a uniform|dangerous jobs
    parts of the face|bones or organs in the body|things made of glass|things made of wool|things you can fold
    things at a wedding|things at an airport|things at the beach|words that rhyme with cat|animal noises`)
    .map(function (x) { return "Name 3 " + x; });

  D.sync = pairs(`Real Christmas tree~Fake Christmas tree|Open gifts on Christmas Eve~Open gifts on Christmas Day|Mince pies~Yule log|Turkey~Anything but turkey|Home Alone~Elf
    White lights~Coloured lights|Give the present~Get the present|Mariah on repeat~Total silence until January|Eggnog~Mulled wine|Star on top~Angel on top
    Kiss Santa~Kiss the Grinch|Be an elf~Be a reindeer|Matching family pyjamas~Ugly Christmas jumpers|Snowball fight~Hot chocolate by the fire|Host Christmas dinner~Do all the washing up
    Shop in November~Panic on 24 December|Gift cards~Surprise presents|Neat wrapping~Chuck it in a gift bag|Love sprouts~Ban sprouts|Christmas at home~Christmas on a beach
    Sing a carol solo~Dance on the table|Family charades~Nap on the sofa|Peek at presents~Wait like a saint|Regift it~Keep it and smile|Stuck in a lift with Santa~Stuck in a lift with your ex
    Christmas dinner at noon~Christmas dinner at night|Leftovers cold from the fridge~Leftovers in a sandwich|Big New Year's Eve party~In bed by ten|Naughty list~Nice list
    Text back instantly~Reply in three business days|Window seat~Aisle seat|Early bird~Night owl|Sweet~Salty|Cats~Dogs
    Beach holiday~City break|Pineapple on pizza~Pineapple is a crime|Tea~Coffee|Call~Text|Shower in the morning~Shower at night
    Give up cheese~Give up chocolate|Karaoke star~Karaoke audience|First on the dance floor~Guarding the snacks|Lose your phone~Lose your wallet|Read minds~Be invisible
    Fight one horse-sized duck~Fight 100 duck-sized horses|Always ten minutes late~Always an hour early|Split the bill evenly~Pay for what you had|Big spoon~Little spoon|Tequila~Wine
    Famous but broke~Rich but unknown|Travel to the past~Travel to the future|Cook dinner~Order in|Snore loudly~Talk in your sleep|Leave without saying goodbye~Take an hour to say goodbye
    Watch the film~Read the book|Haunted house~Roller coaster|Socks in bed~Socks in bed are illegal|Show your search history~Show your bank balance|Kiss on the first date~Make them wait`)
    .concat(list(`fall asleep before dessert on Christmas Day|cry at a Christmas advert|start singing Mariah Carey in October|burn the Christmas dinner|forget to buy a present until the last minute
      regift something back to the person who gave it|get stuck in a chimney|be on Santa's naughty list|knock over the Christmas tree|eat a whole tin of chocolates in one sitting
      start a snowball fight with strangers|embarrass themselves at the office party|wear a Christmas jumper in July|cheat at a board game and deny it|peek at their presents and act surprised
      kiss someone under the mistletoe tonight|give everybody socks|break their New Year's resolution by lunchtime|be fired as one of Santa's elves|leave the price tag on a present
      text their ex after two drinks|get lost with the map open|become famous by accident|survive a zombie apocalypse|laugh at the worst possible moment
      send a message to the wrong group chat|talk their way out of a parking ticket|win a reality TV show|join a cult for the free snacks|be late to their own wedding
      adopt ten cats|spend the rent on something silly|trip over nothing|have a secret second phone|become a millionaire and tell nobody
      dance on a table tonight|be asleep on the sofa by midnight|start an argument over the rules`)
      .map(function (x) { return "Who's most likely to " + x; }));

  D.slips = list(`Santa Claus|Rudolph|The Grinch|Ebenezer Scrooge|Frosty the Snowman|Mrs Claus|Buddy the Elf|Mariah Carey|Kevin from Home Alone|Jack Frost
    The Three Wise Men|Baby Jesus|Elf on the Shelf|A nutcracker|Gingerbread man|Candy cane|Christmas cracker|Paper crown|Brussels sprouts|Pigs in blankets
    Mistletoe|Fairy lights|Advent calendar|Snow globe|Snow angel|Snowball fight|Yellow snow|Lump of coal|Naughty list|Secret Santa
    Christmas jumper|Itchy woolly socks|Turkey leftovers|Flaming pudding|Mulled wine|Eggnog|Chimney|Sleigh ride|Letter to Santa|Wrapping paper
    Christmas tree|Carol singers|Boxing Day sales|New Year's Eve|Midnight kiss|Bah humbug|Ho ho ho|Tinsel|Ice skating|Skiing
    Penguin|Polar bear|Reindeer poo|Last-minute shopping|Awkward family photo|Grandma's dentures|Drunk uncle|Rocking horse|Drummer boy|Jingle bells
    Beyoncé|Elvis Presley|Michael Jackson|Taylor Swift|Lady Gaga|Freddie Mercury|Cristiano Ronaldo|Usain Bolt|Gordon Ramsay|Dwayne Johnson
    Albert Einstein|Cleopatra|Napoleon|Shakespeare|Mona Lisa|Dracula|Sherlock Holmes|James Bond|Darth Vader|Harry Potter
    Shrek|Barbie|Batman|Spider-Man|King Kong|Godzilla|Pinocchio|Cinderella|Mr Bean|SpongeBob SquarePants
    Titanic|Jaws|Loch Ness Monster|Bigfoot|Tooth Fairy|Cupid|Medusa|The Eiffel Tower|Statue of Liberty|Bermuda Triangle
    Moonwalk|Macarena|Karaoke|Selfie stick|Sat nav|Traffic warden|Toilet brush|Whoopee cushion|Rubber duck|Fake tan
    Bad haircut|Hangover|Brain freeze|Wet handshake|Sumo wrestler|Bagpipes|Hula hoop|Trampoline|Hot tub|Speed dating
    Man flu|Dad dancing|Mid-life crisis|Bungee jump|Double chin|Chewing gum|Garlic breath|Sleepwalker`);
})(window.DECKS);
