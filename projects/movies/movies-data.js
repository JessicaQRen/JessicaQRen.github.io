// Every film rated: title | year | stars
const FILMS = `
The Holdovers | 2023 | 5
Oppenheimer | 2023 | 4.5
Barbie | 2023 | 4
Newsies | 1992 | 5
The Perks of Being a Wallflower | 2012 | 5
Everything Everywhere All at Once | 2022 | 3
Fight Club | 1999 | 3.5
La La Land | 2016 | 4
Joker | 2019 | 4.5
Spider-Man: Into the Spider-Verse | 2018 | 4.5
Whiplash | 2014 | 4.5
The Batman | 2022 | 4
Knives Out | 2019 | 4.5
The Dark Knight | 2008 | 5
The Truman Show | 1998 | 5
Spider-Man: Across the Spider-Verse | 2023 | 4
Lady Bird | 2017 | 3.5
American Psycho | 2000 | 4.5
The Wolf of Wall Street | 2013 | 4
Spider-Man: No Way Home | 2021 | 4
Forrest Gump | 1994 | 3.5
Avengers: Infinity War | 2018 | 3.5
Glass Onion | 2022 | 4
Baby Driver | 2017 | 4.5
Avengers: Endgame | 2019 | 3
Call Me by Your Name | 2017 | 4
10 Things I Hate About You | 1999 | 5
Ratatouille | 2007 | 4.5
The Social Network | 2010 | 5
Scott Pilgrim vs. the World | 2010 | 4
Dead Poets Society | 1989 | 5
Inside Out | 2015 | 4.5
Jojo Rabbit | 2019 | 5
Guardians of the Galaxy | 2014 | 3.5
Black Panther | 2018 | 3.5
Good Will Hunting | 1997 | 4.5
Mad Max: Fury Road | 2015 | 4.5
Coco | 2017 | 5
Titanic | 1997 | 4
Donnie Darko | 2001 | 3.5
Up | 2009 | 3
Mean Girls | 2004 | 5
Star Wars | 1977 | 5
Avatar: The Way of Water | 2022 | 1
Guardians of the Galaxy Vol. 3 | 2023 | 3
Spider-Man: Homecoming | 2017 | 4
Back to the Future | 1985 | 4.5
Soul | 2020 | 4.5
Top Gun: Maverick | 2022 | 3.5
Howl’s Moving Castle | 2004 | 4
The Hunger Games | 2012 | 4.5
Deadpool | 2016 | 5
Harry Potter and the Prisoner of Azkaban | 2004 | 5
The Lighthouse | 2019 | 4
WALL·E | 2008 | 5
Thor: Ragnarok | 2017 | 2
Harry Potter and the Philosopher’s Stone | 2001 | 5
Avatar | 2009 | 2
Doctor Strange in the Multiverse of Madness | 2022 | 2.5
Spider-Man: Far From Home | 2019 | 3.5
The Breakfast Club | 1985 | 5
The Avengers | 2012 | 3.5
Memento | 2000 | 4
Killers of the Flower Moon | 2023 | 4
A Walk to Remember | 2002 | 3
Fly Me to the Moon | 2024 | 3
Deadpool 2 | 2018 | 4
Brokeback Mountain | 2005 | 5
The Hunger Games: The Ballad of Songbirds & Snakes | 2023 | 3.5
Jaws | 1975 | 4
Mean Girls | 2024 | 2
Superbad | 2007 | 4
Shrek | 2001 | 4.5
No Hard Feelings | 2023 | 2
Ghostbusters | 1984 | 4.5
Singin’ in the Rain | 1952 | 5
Challengers | 2024 | 4
Artemis Fowl | 2020 | 0.5
Harry Potter and the Chamber of Secrets | 2002 | 4
Harry Potter and the Order of the Phoenix | 2007 | 4
Harry Potter and the Half-Blood Prince | 2009 | 2.5
Harry Potter and the Deathly Hallows: Part 2 | 2011 | 3.5
Harry Potter and the Deathly Hallows: Part 1 | 2010 | 4
Anyone But You | 2023 | 3
Twilight | 2008 | 3.5
The Twilight Saga: New Moon | 2009 | 3
Mary Poppins | 1964 | 5
Gifted | 2017 | 3.5
Mary Poppins Returns | 2018 | 3
Matilda | 1996 | 5
Miracle | 2004 | 5
The Wizard of Oz | 1939 | 5
Emily the Criminal | 2022 | 3.5
Monsters University | 2013 | 4
Ingrid Goes West | 2017 | 2
Dirty Grandpa | 2016 | 0.5
Captain America: The First Avenger | 2011 | 4
Captain Marvel | 2019 | 3
Iron Man | 2008 | 4
The Incredible Hulk | 2008 | 2.5
Iron Man 2 | 2010 | 2.5
BlackBerry | 2023 | 3.5
The Devil Wears Prada | 2006 | 4
Ocean’s Eleven | 2001 | 5
The Ministry of Ungentlemanly Warfare | 2024 | 2
Bad Words | 2013 | 3.5
Uglies | 2024 | 0.5
Operation Mincemeat | 2021 | 4
Inside Out 2 | 2024 | 4
Bo Burnham: Words, Words, Words | 2010 | 4
Bo Burnham: What. | 2013 | 4
Bo Burnham: Make Happy | 2016 | 4.5
Bo Burnham: Inside | 2021 | 5
Sabrina | 1954 | 4
Scarface | 1983 | 4.5
Bridesmaids | 2011 | 3.5
Billy Elliot | 2000 | 4.5
Airplane! | 1980 | 3.5
Not Another Teen Movie | 2001 | 4.5
Woman of the Hour | 2023 | 3
Percy Jackson & the Olympians: The Lightning Thief | 2010 | 2
Percy Jackson: Sea of Monsters | 2013 | 1
Fantastic Beasts and Where to Find Them | 2016 | 2.5
Fantastic Beasts: The Crimes of Grindelwald | 2018 | 0.5
Fantastic Beasts: The Secrets of Dumbledore | 2022 | 1.5
The Theory of Everything | 2014 | 3.5
A Beautiful Mind | 2001 | 4
The Trial of the Chicago 7 | 2020 | 5
Borat: Cultural Learnings of America for Make Benefit Glorious Nation of Kazakhstan | 2006 | 5
Luca | 2021 | 5
Borat Subsequent Moviefilm: Delivery of Prodigious Bribe to American Regime for Make Benefit Once Glorious Nation of Kazakhstan | 2020 | 3.5
Black Swan | 2010 | 4
The Grand Budapest Hotel | 2014 | 3
Cars | 2006 | 4
Juno | 2007 | 4.5
Batman Begins | 2005 | 4.5
The Dark Knight Rises | 2012 | 3.5
The Royal Tenenbaums | 2001 | 3
21 Jump Street | 2012 | 5
22 Jump Street | 2014 | 4.5
The Mitchells vs. the Machines | 2021 | 4.5
White Chicks | 2004 | 3
What to Expect When You’re Expecting | 2012 | 4
Deadpool & Wolverine | 2024 | 4
Father Figures | 2017 | 3
Our Little Secret | 2024 | 2.5
Senior Year | 2022 | 2
Wine Country | 2019 | 2.5
We’re the Millers | 2013 | 4
Queenpins | 2021 | 1.5
The Prestige | 2006 | 4.5
Demetri Martin: The Overthinker | 2018 | 4
A Nonsense Christmas with Sabrina Carpenter | 2024 | 4.5
Eternal Sunshine of the Spotless Mind | 2004 | 3
The Great Debaters | 2007 | 3.5
Wicked | 2024 | 3.5
Falling for Christmas | 2022 | 1.5
Instant Family | 2018 | 3
Easy A | 2010 | 5
May December | 2023 | 4.5
Despicable Me | 2010 | 4
Despicable Me 4 | 2024 | 1.5
Despicable Me 2 | 2013 | 2.5
Despicable Me 3 | 2017 | 3
Minions | 2015 | 3
Minions: The Rise of Gru | 2022 | 1.5
Back to the Future Part II | 1989 | 4
Back to the Future Part III | 1990 | 3
Cunk on Earth | 2022 | 5
Cunk on Life | 2024 | 5
But I’m a Cheerleader | 1999 | 3
Mr. & Mrs. Smith | 2005 | 4.5
Ferdinand | 2017 | 3
Fallen | 2016 | 0.5
The Boss Baby | 2017 | 4.5
Miss Congeniality | 2000 | 4.5
The Founder | 2016 | 4.5
The Blues Brothers | 1980 | 4.5
The Martian | 2015 | 4
Weird: The Al Yankovic Story | 2022 | 3
The Fabelmans | 2022 | 4.5
Ready Player One | 2018 | 2.5
A Real Pain | 2024 | 4
Napoleon Dynamite | 2004 | 4.5
Annie | 2014 | 2.5
17 Again | 2009 | 2.5
Ice Princess | 2005 | 3.5
Home Alone 2: Lost in New York | 1992 | 5
Clueless | 1995 | 2.5
Edward Scissorhands | 1990 | 2.5
Home Alone | 1990 | 5
Middle School: The Worst Years of My Life | 2016 | 2
Red Notice | 2021 | 1
Thank You for Smoking | 2005 | 4
Never Been Kissed | 1999 | 2
Project X | 2012 | 2
Eighth Grade | 2018 | 4
Bo Burnham: The Inside Outtakes | 2022 | 4.5
Dallas Buyers Club | 2013 | 3.5
Anora | 2024 | 3.5
Nightcrawler | 2014 | 4
The Edge of Seventeen | 2016 | 4
Baby Reindeer | 2024 | 5
Adolescence | 2025 | 4.5
Enola Holmes 2 | 2022 | 3
Enola Holmes | 2020 | 4.5
1917 | 2019 | 4
The Princess Diaries | 2001 | 4
The Princess Diaries 2: Royal Engagement | 2004 | 3.5
Porco Rosso | 1992 | 4.5
Hugo | 2011 | 3.5
Sherlock: The Abominable Bride | 2016 | 3
WandaVision | 2021 | 4
Hawkeye | 2021 | 3
She-Hulk: Attorney at Law | 2022 | 2
ted | 2024 | 4
Ripley | 2024 | 4.5
The Croods: A New Age | 2020 | 1.5
The Croods | 2013 | 2.5
The Boss Baby: Family Business | 2021 | 1
The Secret Life of Pets | 2016 | 2
The Secret Life of Pets 2 | 2019 | 1.5
Sing | 2016 | 2.5
Holes | 2003 | 4.5
The Flintstones | 1994 | 3
The Flintstones in Viva Rock Vegas | 2000 | 1.5
The Twilight Saga: Eclipse | 2010 | 2
Diary of a Wimpy Kid | 2010 | 2.5
Diary of a Wimpy Kid: Rodrick Rules | 2011 | 3
Diary of a Wimpy Kid: Dog Days | 2012 | 1.5
Diary of a Wimpy Kid: The Long Haul | 2017 | 1
Diary of a Wimpy Kid | 2021 | 1
Diary of a Wimpy Kid: Rodrick Rules | 2022 | 2
The Curse | 2023 | 4.5
Jennifer’s Body | 2009 | 4.5
The Simpsons Movie | 2007 | 4.5
Legally Blonde | 2001 | 5
The Hunger Games: Catching Fire | 2013 | 4.5
The Hunger Games: Mockingjay – Part 1 | 2014 | 4
The Hunger Games: Mockingjay – Part 2 | 2015 | 4
A Wrinkle in Time | 2018 | 2.5
Roald Dahl’s Matilda the Musical | 2022 | 3.5
Mulan | 1998 | 5
Mulan II | 2004 | 2.5
Mulan | 2020 | 1.5
The Incredibles | 2004 | 5
Finding Nemo | 2003 | 4.5
Ralph Breaks the Internet | 2018 | 2
Pulp Fiction | 1994 | 3.5
Toy Story | 1995 | 4.5
The Lego Movie | 2014 | 5
The Lego Movie 2: The Second Part | 2019 | 3.5
Toy Story 3 | 2010 | 4
Toy Story 2 | 1999 | 4
Toy Story 4 | 2019 | 3
Crazy Rich Asians | 2018 | 5
Amsterdam | 2022 | 3
Love, Simon | 2018 | 3
Beijing Bicycle | 2001 | 3
Brigsby Bear | 2017 | 3.5
Crazy, Stupid, Love. | 2011 | 4.5
Now You See Me | 2013 | 4
Now You See Me 2 | 2016 | 2.5
Ocean’s Thirteen | 2007 | 3.5
Couples Retreat | 2009 | 2
David Holmes: The Boy Who Lived | 2023 | 3.5
The Willoughbys | 2020 | 4.5
Willy Wonka & the Chocolate Factory | 1971 | 4
Charlie and the Chocolate Factory | 2005 | 3.5
Catch Me If You Can | 2002 | 4.5
Late Night with the Devil | 2023 | 4
The Great Gatsby | 2013 | 3.5
Green Book | 2018 | 3
How to Train Your Dragon | 2010 | 4.5
How to Train Your Dragon 2 | 2014 | 4
How to Train Your Dragon: The Hidden World | 2019 | 3.5
Paper Towns | 2015 | 3
Heathers | 1989 | 4
Girl, Interrupted | 1999 | 3
The Lego Ninjago Movie | 2017 | 2.5
The Lego Batman Movie | 2017 | 4.5
E.T. the Extra-Terrestrial | 1982 | 4.5
Kung Fu Panda 3 | 2016 | 3.5
Kung Fu Panda 4 | 2024 | 2.5
Kung Fu Panda 2 | 2011 | 5
Kung Fu Panda | 2008 | 5
The One and Only Ivan | 2020 | 2
Interstellar | 2014 | 5
Dunkirk | 2017 | 4
Incredibles 2 | 2018 | 4
Hotel Transylvania | 2012 | 4.5
Hotel Transylvania 2 | 2015 | 4
Hotel Transylvania 3: Summer Vacation | 2018 | 2
Shrek 2 | 2004 | 5
Shrek the Third | 2007 | 2
Shrek Forever After | 2010 | 3
Hotel Transylvania: Transformania | 2022 | 3
Paddington | 2014 | 4.5
Peter Rabbit | 2018 | 4
Peter Rabbit 2: The Runaway | 2021 | 3.5
Puss in Boots | 2011 | 3.5
Puss in Boots: The Last Wish | 2022 | 4.5
Sherlock Gnomes | 2018 | 2.5
Gnomeo & Juliet | 2011 | 4.5
The Falcon and the Winter Soldier | 2021 | 3.5
Sherlock Holmes | 2009 | 4
Sherlock Holmes: A Game of Shadows | 2011 | 3
Loki | 2021 | 3.5
Moon Knight | 2022 | 4
Ms. Marvel | 2022 | 3
Paddington in Peru | 2024 | 3.5
My Neighbor Totoro | 1988 | 5
Jumanji: Welcome to the Jungle | 2017 | 2.5
Furiosa: A Mad Max Saga | 2024 | 3
Wet Hot American Summer | 2001 | 4
The Emoji Movie | 2017 | 0.5
Varsity Blues | 1999 | 2.5
Beetlejuice | 1988 | 4
Beetlejuice Beetlejuice | 2024 | 3.5
The Departed | 2006 | 4.5
Captain America: Brave New World | 2025 | 1.5
KPop Demon Hunters | 2025 | 4
Megamind | 2010 | 4
Beauty and the Beast | 1991 | 5
The Lion King | 1994 | 4
Big Hero 6 | 2014 | 4.5
Wish Dragon | 2021 | 4
The Princess Bride | 1987 | 3.5
Monsters, Inc. | 2001 | 4.5
Superman | 2025 | 3.5
Mamma Mia! | 2008 | 4
Fantastic Mr. Fox | 2009 | 3
Mamma Mia! Here We Go Again | 2018 | 3
Moana 2 | 2024 | 2
Aladdin | 1992 | 4.5
Wreck-It Ralph | 2012 | 3.5
Frozen | 2013 | 5
Tangled | 2010 | 4
Frozen II | 2019 | 2
Cinderella | 1950 | 4
Brave | 2012 | 4
The Little Mermaid | 1989 | 4
Moana | 2016 | 5
Snow White and the Seven Dwarfs | 1937 | 3.5
Sleeping Beauty | 1959 | 3
Pocahontas | 1995 | 2.5
13 Going on 30 | 2004 | 3
Ferris Bueller’s Day Off | 1986 | 5
Hit Man | 2023 | 4
Jurassic Park | 1993 | 4.5
The Fall Guy | 2024 | 3.5
Frankenstein | 1931 | 4
Bride of Frankenstein | 1935 | 4.5
Scream | 1996 | 3
Cruella | 2021 | 3.5
Pitch Perfect | 2012 | 4
Pitch Perfect 2 | 2015 | 3.5
27 Dresses | 2008 | 3.5
The Hangover | 2009 | 2.5
Turbo | 2013 | 2
There Will Be Blood | 2007 | 3.5
Normal People | 2020 | 4
The Adam Project | 2022 | 4
Zootopia 2 | 2025 | 4.5
Zootopia | 2016 | 4
Timmy Failure: Mistakes Were Made | 2020 | 2.5
Chip ’n Dale: Rescue Rangers | 2022 | 4
Wake Up Dead Man | 2025 | 4.5
Klaus | 2019 | 5
Jingle Bell Heist | 2025 | 1
Funny People | 2009 | 3.5
Cyberpunk: Edgerunners | 2022 | 4.5
Love Hard | 2021 | 2.5
Dangal | 2016 | 4.5
Spirited Away | 2001 | 4
Inglourious Basterds | 2009 | 5
The Empire Strikes Back | 1980 | 4.5
Return of the Jedi | 1983 | 4
Star Wars: Episode I – The Phantom Menace | 1999 | 3.5
Star Wars: Episode II – Attack of the Clones | 2002 | 3
Star Wars: Episode III – Revenge of the Sith | 2005 | 4
Star Wars: The Force Awakens | 2015 | 2.5
Star Wars: The Rise of Skywalker | 2019 | 2
Star Wars: The Last Jedi | 2017 | 2.5
Rogue One: A Star Wars Story | 2016 | 3
Solo: A Star Wars Story | 2018 | 2
The Amazing Spider-Man 2 | 2014 | 3.5
The Amazing Spider-Man | 2012 | 4
Spider-Man | 2002 | 4.5
Spider-Man 2 | 2004 | 4.5
Spider-Man 3 | 2007 | 3.5
Free Solo | 2018 | 3.5
Fast Times at Ridgemont High | 1982 | 3
Stranger Things 5: The Finale | 2025 | 3.5
Zoolander | 2001 | 4
Regretting You | 2025 | 3
The Angry Birds Movie | 2016 | 2
The Bad Seed | 2018 | 2
Saltburn | 2023 | 3
Harry Potter and the Goblet of Fire | 2005 | 4.5
A Clockwork Orange | 1971 | 3.5
Stand by Me | 1986 | 3.5
My Suicide | 2009 | 4
Honey Don’t! | 2025 | 1.5
tick, tick... BOOM! | 2021 | 4.5
Monster Hunter | 2020 | 3.5
Ne Zha | 2019 | 4
Ne Zha 2 | 2025 | 4.5
The Fault in Our Stars | 2014 | 2
Marie Antoinette | 2006 | 4
National Treasure | 2004 | 4
National Treasure: Book of Secrets | 2007 | 3
Turtles All the Way Down | 2024 | 2.5
Veronica Mars | 2014 | 4
The Proposal | 2009 | 1.5
Thunderbolts* | 2025 | 3
Wonder | 2017 | 4
The Karate Kid | 2010 | 3
Jumanji: The Next Level | 2019 | 1.5
Paddington 2 | 2017 | 4.5
Cars 3 | 2017 | 3.5
The Karate Kid | 1984 | 5
Onward | 2020 | 4.5
Captain America: Civil War | 2016 | 3.5
The Terminal | 2004 | 3.5
Thor | 2011 | 2
Iron Man 3 | 2013 | 2.5
Thor: The Dark World | 2013 | 1
Captain America: The Winter Soldier | 2014 | 4
Avengers: Age of Ultron | 2015 | 3
Ant-Man | 2015 | 3
Doctor Strange | 2016 | 4
Guardians of the Galaxy Vol. 2 | 2017 | 4
Ant-Man and the Wasp | 2018 | 2.5
Black Widow | 2021 | 2.5
Shang-Chi and the Legend of the Ten Rings | 2021 | 3.5
Eternals | 2021 | 2
Thor: Love and Thunder | 2022 | 2
Werewolf by Night | 2022 | 4
Black Panther: Wakanda Forever | 2022 | 2.5
The Guardians of the Galaxy Holiday Special | 2022 | 3
Ant-Man and the Wasp: Quantumania | 2023 | 2
The Marvels | 2023 | 2.5
Echo | 2024 | 3
Agatha All Along | 2024 | 4
The Fantastic 4: First Steps | 2025 | 5
Wonder Man | 2026 | 4
The Incubus | 2010 | 0.5
The Big Short | 2015 | 4
Now You See Me: Now You Don’t | 2025 | 4
Hairspray | 2007 | 2.5
Wicked: For Good | 2025 | 2
The Godfather | 1972 | 3.5
Rain Man | 1988 | 4
Obsession | 2025 | 4.5
War Horse | 2011 | 2.5
The BFG | 2016 | 2
The Parent Trap | 1998 | 4
Red, White & Royal Blue | 2023 | 1.5
Freaky Friday | 2003 | 3.5
High School Musical | 2006 | 4.5
School of Rock | 2003 | 3.5
The Notebook | 2004 | 3.5
Shutter Island | 2010 | 2.5
It’s a Mad, Mad, Mad, Mad World | 1963 | 5
Phineas and Ferb The Movie: Across the 2nd Dimension | 2011 | 4.5
Phineas and Ferb the Movie: Candace Against the Universe | 2020 | 3.5
Austin Powers: International Man of Mystery | 1997 | 4.5
Austin Powers: The Spy Who Shagged Me | 1999 | 4
Austin Powers in Goldmember | 2002 | 3
Full Metal Jacket | 1987 | 4
Hundreds of Beavers | 2022 | 3.5
The Rocky Horror Picture Show | 1975 | 4
Leviticus | 2026 | 3
Girls Like Girls | 2026 | 3
Dead Man’s Wire | 2025 | 3.5
Happy Gilmore | 1996 | 4
The Drama | 2026 | 4
The Greatest Showman | 2017 | 4
The Bad Guys | 2022 | 4.5
The Bad Guys 2 | 2025 | 4
Enola Holmes 3 | 2026 | 3.5
Twinless | 2025 | 4
Confessions of a Shopaholic | 2009 | 3.5
An American Tail | 1986 | 4
Heartstopper Forever | 2026 | 4.5
The Plague | 2025 | 4
Alex Strangelove | 2018 | 2
Animal House | 1978 | 3
Venom | 2018 | 3.5
Venom: Let There Be Carnage | 2021 | 2
Venom: The Last Dance | 2024 | 2.5
Trollhunters: Rise of the Titans | 2021 | 2
Spider-Man: Brand New Day | 2026 | 4.5
The Odyssey | 2026 | 4
Nimrods | 2025 | 4.5
Raiders of the Lost Ark | 1981 | 5
Indiana Jones and the Temple of Doom | 1984 | 4
Indiana Jones and the Last Crusade | 1989 | 5
Indiana Jones and the Kingdom of the Crystal Skull | 2008 | 3.5
Indiana Jones and the Dial of Destiny | 2023 | 1.5
Dumb and Dumber | 1994 | 3
Dumb and Dumber To | 2014 | 1
Enron: The Smartest Guys in the Room | 2005 | 3.5
October Sky | 1999 | 5
The Hunting Ground | 2015 | 4
John Mulaney: The Comeback Kid | 2015 | 4
John Mulaney: Kid Gorgeous at Radio City | 2018 | 4
John Mulaney: Baby J | 2023 | 3.5
Moneyball | 2011 | 4.5
Dr. Seuss’ The Grinch Musical | 2020 | 0.5
My Oxford Year | 2025 | 1.5
Kick-Ass | 2010 | 3.5
Fifty Shades of Grey | 2015 | 1
Megalopolis | 2024 | 1.5
No Half Measures: Creating the Final Season of Breaking Bad | 2013 | 5
Minions & Monsters | 2026 | 4
Emilia Pérez | 2024 | 0.5
You Can See Everything | 2026 | 5
Lorne | 2026 | 5
The One About Matthew Perry | 2026 | 3
Food, Inc. 2 | 2023 | 2.5
Darkest Hour | 2017 | 2.5
Tony | 2026 | 4.5
One Day | 2024 | 4.5
One Night Only | 2026 | 1.5
Toy Story 5 | 2026 | 3
Treasure Planet | 2002 | 4
Cunk on Cinema | 2026 | 5
Die Hard | 1988 | 4.5
Dr. No | 1962 | 3.5
From Russia with Love | 1963 | 3.5
Goldfinger | 1964 | 4
Thunderball | 1965 | 2.5
You Only Live Twice | 1967 | 2.5
Beautiful Boy | 2018 | 5
Project Hail Mary | 2026 | 5
Mr. Monk’s Last Case: A Monk Movie | 2023 | 3
How to Lose a Guy in 10 Days | 2003 | 3.5
Hot Summer Nights | 2017 | 2.5
The Social Reckoning | 2026 | 2
The Altruists | 2026 | 2
Taylor Swift: The Eras Tour | 2023 | 2.5
The Last Airbender | 2010 | 0.5
The Muppet Christmas Carol | 1992 | 5
Boyhood | 2014 | 3
Being Heumann | 2026 | 4
The Twilight Saga: Breaking Dawn – Part 2 | 2012 | 1
The Twilight Saga: Breaking Dawn – Part 1 | 2011 | 1.5
My Friend Dahmer | 2017 | 2
X-Men Origins: Wolverine | 2009 | 2
X-Men: First Class | 2011 | 4
Silver Linings Playbook | 2012 | 3.5
The Lost City | 2022 | 2
Baywatch | 2017 | 1
Club Kid | 2026 | 5
`;

// Series in release order: # name, then title | year. Each film must also be in FILMS.
const SERIES = `
# Harry Potter
Harry Potter and the Philosopher’s Stone | 2001
Harry Potter and the Chamber of Secrets | 2002
Harry Potter and the Prisoner of Azkaban | 2004
Harry Potter and the Goblet of Fire | 2005
Harry Potter and the Order of the Phoenix | 2007
Harry Potter and the Half-Blood Prince | 2009
Harry Potter and the Deathly Hallows: Part 1 | 2010
Harry Potter and the Deathly Hallows: Part 2 | 2011

# Fantastic Beasts
Fantastic Beasts and Where to Find Them | 2016
Fantastic Beasts: The Crimes of Grindelwald | 2018
Fantastic Beasts: The Secrets of Dumbledore | 2022

# Hunger Games
The Hunger Games | 2012
The Hunger Games: Catching Fire | 2013
The Hunger Games: Mockingjay – Part 1 | 2014
The Hunger Games: Mockingjay – Part 2 | 2015
The Hunger Games: The Ballad of Songbirds & Snakes | 2023

# Twilight
Twilight | 2008
The Twilight Saga: New Moon | 2009
The Twilight Saga: Eclipse | 2010
The Twilight Saga: Breaking Dawn – Part 1 | 2011
The Twilight Saga: Breaking Dawn – Part 2 | 2012

# Despicable Me
Despicable Me | 2010
Despicable Me 2 | 2013
Despicable Me 3 | 2017
Despicable Me 4 | 2024

# Minions
Minions | 2015
Minions: The Rise of Gru | 2022
Minions & Monsters | 2026

# Kung Fu Panda
Kung Fu Panda | 2008
Kung Fu Panda 2 | 2011
Kung Fu Panda 3 | 2016
Kung Fu Panda 4 | 2024

# Shrek
Shrek | 2001
Shrek 2 | 2004
Shrek the Third | 2007
Shrek Forever After | 2010

# Toy Story
Toy Story | 1995
Toy Story 2 | 1999
Toy Story 3 | 2010
Toy Story 4 | 2019
Toy Story 5 | 2026

# How to Train Your Dragon
How to Train Your Dragon | 2010
How to Train Your Dragon 2 | 2014
How to Train Your Dragon: The Hidden World | 2019

# Hotel Transylvania
Hotel Transylvania | 2012
Hotel Transylvania 2 | 2015
Hotel Transylvania 3: Summer Vacation | 2018
Hotel Transylvania: Transformania | 2022

# Paddington
Paddington | 2014
Paddington 2 | 2017
Paddington in Peru | 2024

# Puss in Boots
Puss in Boots | 2011
Puss in Boots: The Last Wish | 2022

# Spider-Man (Raimi)
Spider-Man | 2002
Spider-Man 2 | 2004
Spider-Man 3 | 2007

# Amazing Spider-Man
The Amazing Spider-Man | 2012
The Amazing Spider-Man 2 | 2014

# Iron Man
Iron Man | 2008
Iron Man 2 | 2010
Iron Man 3 | 2013

# Thor
Thor | 2011
Thor: The Dark World | 2013
Thor: Ragnarok | 2017
Thor: Love and Thunder | 2022

# Captain America
Captain America: The First Avenger | 2011
Captain America: The Winter Soldier | 2014
Captain America: Civil War | 2016
Captain America: Brave New World | 2025

# Guardians of the Galaxy
Guardians of the Galaxy | 2014
Guardians of the Galaxy Vol. 2 | 2017
Guardians of the Galaxy Vol. 3 | 2023

# Ant-Man
Ant-Man | 2015
Ant-Man and the Wasp | 2018
Ant-Man and the Wasp: Quantumania | 2023

# Avengers
The Avengers | 2012
Avengers: Age of Ultron | 2015
Avengers: Infinity War | 2018
Avengers: Endgame | 2019

# Deadpool
Deadpool | 2016
Deadpool 2 | 2018
Deadpool & Wolverine | 2024

# Venom
Venom | 2018
Venom: Let There Be Carnage | 2021
Venom: The Last Dance | 2024

# Indiana Jones
Raiders of the Lost Ark | 1981
Indiana Jones and the Temple of Doom | 1984
Indiana Jones and the Last Crusade | 1989
Indiana Jones and the Kingdom of the Crystal Skull | 2008
Indiana Jones and the Dial of Destiny | 2023

# Back to the Future
Back to the Future | 1985
Back to the Future Part II | 1989
Back to the Future Part III | 1990

# Now You See Me
Now You See Me | 2013
Now You See Me 2 | 2016
Now You See Me: Now You Don’t | 2025

# Austin Powers
Austin Powers: International Man of Mystery | 1997
Austin Powers: The Spy Who Shagged Me | 1999
Austin Powers in Goldmember | 2002

# Home Alone
Home Alone | 1990
Home Alone 2: Lost in New York | 1992

# Bad Guys
The Bad Guys | 2022
The Bad Guys 2 | 2025

# Enola Holmes
Enola Holmes | 2020
Enola Holmes 2 | 2022
Enola Holmes 3 | 2026

# Zootopia
Zootopia | 2016
Zootopia 2 | 2025

# Moana
Moana | 2016
Moana 2 | 2024

# Frozen
Frozen | 2013
Frozen II | 2019

# Inside Out
Inside Out | 2015
Inside Out 2 | 2024

# Incredibles
The Incredibles | 2004
Incredibles 2 | 2018

# Boss Baby
The Boss Baby | 2017
The Boss Baby: Family Business | 2021

# Secret Life of Pets
The Secret Life of Pets | 2016
The Secret Life of Pets 2 | 2019

# Croods
The Croods | 2013
The Croods: A New Age | 2020

# Pitch Perfect
Pitch Perfect | 2012
Pitch Perfect 2 | 2015

# Mamma Mia!
Mamma Mia! | 2008
Mamma Mia! Here We Go Again | 2018

# Princess Diaries
The Princess Diaries | 2001
The Princess Diaries 2: Royal Engagement | 2004

# National Treasure
National Treasure | 2004
National Treasure: Book of Secrets | 2007

# Jumanji
Jumanji: Welcome to the Jungle | 2017
Jumanji: The Next Level | 2019

# Dumb and Dumber
Dumb and Dumber | 1994
Dumb and Dumber To | 2014

# 21 Jump Street
21 Jump Street | 2012
22 Jump Street | 2014

# Sherlock Holmes
Sherlock Holmes | 2009
Sherlock Holmes: A Game of Shadows | 2011

# Knives Out
Knives Out | 2019
Glass Onion | 2022
Wake Up Dead Man | 2025

# Batman (Nolan)
Batman Begins | 2005
The Dark Knight | 2008
The Dark Knight Rises | 2012

# Ne Zha
Ne Zha | 2019
Ne Zha 2 | 2025

# Mary Poppins
Mary Poppins | 1964
Mary Poppins Returns | 2018

# Percy Jackson
Percy Jackson & the Olympians: The Lightning Thief | 2010
Percy Jackson: Sea of Monsters | 2013

# Wicked
Wicked | 2024
Wicked: For Good | 2025

# Peter Rabbit
Peter Rabbit | 2018
Peter Rabbit 2: The Runaway | 2021

# Lego Movie
The Lego Movie | 2014
The Lego Movie 2: The Second Part | 2019

# Black Panther
Black Panther | 2018
Black Panther: Wakanda Forever | 2022

# Doctor Strange
Doctor Strange | 2016
Doctor Strange in the Multiverse of Madness | 2022

# Beetlejuice
Beetlejuice | 1988
Beetlejuice Beetlejuice | 2024

# Ocean’s
Ocean’s Eleven | 2001
Ocean’s Thirteen | 2007

# Star Wars
Star Wars | 1977
The Empire Strikes Back | 1980
Return of the Jedi | 1983
Star Wars: Episode I – The Phantom Menace | 1999
Star Wars: Episode II – Attack of the Clones | 2002
Star Wars: Episode III – Revenge of the Sith | 2005
Star Wars: The Force Awakens | 2015
Star Wars: The Last Jedi | 2017
Star Wars: The Rise of Skywalker | 2019

# Avatar
Avatar | 2009
Avatar: The Way of Water | 2022

# Borat
Borat: Cultural Learnings of America for Make Benefit Glorious Nation of Kazakhstan | 2006
Borat Subsequent Moviefilm: Delivery of Prodigious Bribe to American Regime for Make Benefit Once Glorious Nation of Kazakhstan | 2020

# Cars
Cars | 2006
Cars 3 | 2017

# Diary of a Wimpy Kid
Diary of a Wimpy Kid | 2010
Diary of a Wimpy Kid: Rodrick Rules | 2011
Diary of a Wimpy Kid: Dog Days | 2012
Diary of a Wimpy Kid: The Long Haul | 2017

# Diary of a Wimpy Kid (animated)
Diary of a Wimpy Kid | 2021
Diary of a Wimpy Kid: Rodrick Rules | 2022

# Flintstones
The Flintstones | 1994
The Flintstones in Viva Rock Vegas | 2000

# Gnomeo & Juliet
Gnomeo & Juliet | 2011
Sherlock Gnomes | 2018

# James Bond
Dr. No | 1962
From Russia with Love | 1963
Goldfinger | 1964
Thunderball | 1965
You Only Live Twice | 1967

# Spider-Man (Holland)
Spider-Man: Homecoming | 2017
Spider-Man: Far From Home | 2019
Spider-Man: No Way Home | 2021
Spider-Man: Brand New Day | 2026

# Spider-Verse
Spider-Man: Into the Spider-Verse | 2018
Spider-Man: Across the Spider-Verse | 2023

# Monsters, Inc.
Monsters, Inc. | 2001
Monsters University | 2013

# Mulan (animated)
Mulan | 1998
Mulan II | 2004

# Phineas and Ferb
Phineas and Ferb The Movie: Across the 2nd Dimension | 2011
Phineas and Ferb the Movie: Candace Against the Universe | 2020

# Wreck-It Ralph
Wreck-It Ralph | 2012
Ralph Breaks the Internet | 2018

# Captain Marvel
Captain Marvel | 2019
The Marvels | 2023

# Frankenstein
Frankenstein | 1931
Bride of Frankenstein | 1935

# The Social Network
The Social Network | 2010
The Social Reckoning | 2026
`;

// Watchlist: title | year
const WATCHLIST = `
After Life | 1998
Lost in Translation | 2003
The Graduate | 1967
Drive | 2011
Birdman or (The Unexpected Virtue of Ignorance) | 2014
Schindler’s List | 1993
Notting Hill | 1999
Office Space | 1999
Speed Racer | 2008
Real Genius | 1985
The Zone of Interest | 2023
A Serious Man | 2009
Watchmen | 2009
Amadeus | 1984
The Manchurian Candidate | 1962
WarGames | 1983
I Saw the TV Glow | 2024
The Matrix | 1999
Pride & Prejudice | 2005
Little Women | 2019
The Shawshank Redemption | 1994
Coraline | 2009
Parasite | 2019
Se7en | 1995
Little Miss Sunshine | 2006
The Naked Gun | 2025
American Pie | 1999
(500) Days of Summer | 2009
Aftersun | 2022
Bottoms | 2023
Moonlight | 2016
The Virgin Suicides | 1999
La Haine | 1995
Rushmore | 1998
Chris Gethard: Career Suicide | 2017
Snatch | 2000
The Gentlemen | 2019
Under the Silver Lake | 2018
Nirvanna the Band the Show the Movie | 2025
Dazed and Confused | 1993
Ironheart | 2025
Eyes of Wakanda | 2025
Marvel Zombies | 2025
Dinner in America | 2020
Eternity | 2025
Babylon | 2022
First Man | 2018
Marty Supreme | 2025
Bugonia | 2025
Sinners | 2025
Scary Movie | 2000
Midsommar | 2019
The Silence of the Lambs | 1991
Inception | 2010
The 40 Year Old Virgin | 2005
The Nice Guys | 2016
One Battle After Another | 2025
Dune | 2021
The Shining | 1980
Dune: Part Two | 2024
The Birdcage | 1996
Trainspotting | 1996
Submarine | 2010
Clue | 1985
Slanted | 2025
What We Do in the Shadows | 2014
Our Hero, Balthazar | 2025
The Portrait of a Lady | 1996
Coyote vs. Acme | 2026
The History of Concrete | 2026
Primetime | 2026
Saving Private Ryan | 1998
Minority Report | 2002
A.I. Artificial Intelligence | 2001
War of the Worlds | 2005
Close Encounters of the Third Kind | 1977
Hook | 1991
The Adventures of Tintin | 2011
Lincoln | 2012
The Mummy | 1999
Musk | 2026
Get Out | 2017
The Six Triple Eight | 2024
Punch-Drunk Love | 2002
The End of Oak Street | 2026
The Only Living Pickpocket in New York | 2026
The Hunger Games: Sunrise on the Reaping | 2026
Digger | 2026
Steve Jobs | 2015
Eraserhead | 1977
Mulholland Drive | 2001
The Life of Chuck | 2024
Moulin Rouge! | 2001
Romeo + Juliet | 1996
Breakfast at Tiffany’s | 1961
Kill Bill: Vol. 1 | 2003
GoodFellas | 1990
12 Angry Men | 1957
2001: A Space Odyssey | 1968
Paris, Texas | 1984
The Sound of Music | 1965
Roman Holiday | 1953
Once Upon a Time... in Hollywood | 2019
One Flew Over the Cuckoo’s Nest | 1975
Sing Street | 2016
Kingsman: The Secret Service | 2014
Kingsman: The Golden Circle | 2017
The King’s Man | 2021
Someone Great | 2019
Waves | 2019
The Worst Person in the World | 2021
Maurice | 1987
Secretary | 2002
NAZA | 2026
The End of the Tour | 2015
Stop Making Sense | 1984
Clayface | 2026
Dune: Part Three | 2026
Heat | 1995
Barry Lyndon | 1975
Seven Samurai | 1954
Blow Out | 1981
The Debut | 2026
Gattaca | 1997
The Secret Life of Walter Mitty | 2013
About Time | 2013
Won’t You Be My Neighbor? | 2018
Eyes Wide Shut | 1999
Brother’s Keeper | 1992
Requiem for a Dream | 2000
A Million Little Pieces | 2018
The Thin Blue Line | 1988
Tender Loving Care | 2026
American Animals | 2018
The Long Walk | 2025
My Own Private Idaho | 1991
Kicking & Screaming | 2005
How to Rob a Bank | 2026
Portrait of a Lady on Fire | 2019
La Bola Negra | 2026
School Ties | 1992
Sound of Metal | 2019
Elsinore | 2026
Cruel Intentions | 1999
Wildwood | 2026
Persepolis | 2007
Citizen Kane | 1941
Frances Ha | 2012
Licorice Pizza | 2021
Phantom Thread | 2017
Split | 2016
The Sixth Sense | 1999
Artificial | 2026
It’s a Wonderful Life | 1946
The Joy Luck Club | 1993
The Dirties | 2013
Mickey 17 | 2025
Broadcast News | 1987
The Florida Project | 2017
The Italian Job | 1969
Chloe | 2009
Marvel Studios Assembled: The Making of X-Men ’97 | 2024
The Wild Robot | 2024
X-Men | 2000
My Old Ass | 2024
Being John Malkovich | 1999
Moonrise Kingdom | 2012
Asteroid City | 2023
A Complete Unknown | 2024
The Boy in the Striped Pyjamas | 2008
The Pianist | 2002
Manchester by the Sea | 2016
Minari | 2020
Loving Vincent | 2017
Margin Call | 2011
Great Expectations | 1998
Melancholia | 2011
The Hours | 2002
Ordinary People | 1980
Jumanji | 1995
I Play Rocky | 2026
Ink | 2026
The Cat in the Hat | 2026
The Squid and the Whale | 2005
The House | 2017
Close | 2022
Zaat | 1971
The Sheep Detectives | 2026
Fjord | 2026
Minotaur | 2026
Stolen Kingdom | 2025
The Usual Suspects | 1995
`;

// Asked first in "Your turn"
const ASK_FIRST = `
Mean Girls
The Dark Knight
La La Land
Shrek 2
Titanic
Avatar
Barbie
Interstellar
Forrest Gump
Frozen
Avengers: Endgame
Home Alone
The Hunger Games
Twilight
Everything Everywhere All at Once
Up
The Emoji Movie
Coco
Fight Club
The Truman Show
Moana 2
Red Notice
10 Things I Hate About You
Harry Potter and the Half-Blood Prince
Joker
Black Panther
The Hangover
Toy Story 4
The Wizard of Oz
Whiplash
Crazy Rich Asians
Shrek the Third
Dead Poets Society
Oppenheimer
Lady Bird
Thor: The Dark World
Knives Out
Star Wars
The Holdovers
Good Will Hunting
Jojo Rabbit
`;
