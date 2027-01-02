// MEDIA CONSUMED. Changes often: by hand, from the admin page, or from the tracker (admin/README.md, "Media consumed").
// The pictures are listed in covers.js.

// The last day the list covers, for the sentence at the top of the page
const MEDIA_THROUGH = 'December 31, 2026';

// Newest month first. Start a month with "# ", then one line each for Books, Films, and TV, with "; " between titles.
// After a title, (again) means reconsumed and (unfinished) means unfinished.
// Give each season of a show its own title, such as Shameless S2.
const MEDIA = `
# January 2027
TV: The Queen's Gambit

# December 2026
Books: American Kingpin; City Limits
Films: Boyhood; X-Men Origins: Wolverine; X-Men: First Class; Silver Linings Playbook; Easy A (again); Club Kid; Love Actually
TV: Cyberpunk: Edgerunners S2; VisionQuest; The Simpsons S37; Minimum Wage; The Body

# November 2026
Films: Lorne; The One About Matthew Perry; The Social Reckoning; One Night Only; Toy Story 5; How to Lose a Guy in 10 Days; Hot Summer Nights; Beautiful Boy; Tony; Treasure Planet; Project Hail Mary; Mr. Monk’s Last Case: A Monk Movie; Superman; Being Heumann
TV: Abbott Elementary S1; Cunk on Cinema; The Altruists

# October 2026
Books: Ten Tomatoes That Changed the World; Creativity, Inc.
Films: My Oxford Year; Kick-Ass; The Perks of Being a Wallflower (again); Megalopolis; Minions & Monsters; You Can See Everything; The Hunting Ground; Fifty Shades of Grey; Emilia Pérez; Regretting You (again)
TV: The Dropout; Matlock S1; Nobody Wants This S3; The Great British Bake Off S17; Matlock S2

# September 2026
Books: Me and Earl and the Dying Girl; Eyeliner; Blindness; Unreasonable Hospitality; The Great Beanie Baby Bubble; London Falling; Brick by Brick; Bad Blood (again); Self-Made Man
Films: Inside (again); The Inside Outtakes (again); The Social Network; Enron: The Smartest Guys in the Room; Airplane!
TV: Cunk on Earth (again); DANG!

# August 2026
Films: Spider-Man: Far From Home (again); Spider-Man: No Way Home (again); Spider-Man: Brand New Day; The Odyssey; Venom: The Last Dance; Nimrods

# July 2026
Books: Cornell '77; Girls Like Girls (book); The Price of Privilege
Films: Kung Fu Panda 4; The Drama; The Greatest Showman (again); The Bad Guys (again); The Bad Guys 2; Confessions of a Shopaholic; Spider-Man; Spider-Man 2; Alex Strangelove; Animal House; Enola Holmes 3; The Plague; Spider-Man: Homecoming (again); Heartstopper Forever; The Holdovers (again); Veronica Mars (movie) (again)

# June 2026
Books: The Art of Doing Science and Engineering (unfinished); The Fish That Ate the Whale; Flash Boys; A Little Life (unfinished); Naked Economics
Films: Noah Kahan: Out of Body; Leviticus; Girls Like Girls (movie); Dead Man's Wire; Happy Gilmore; Jennifer's Body (again)

# May 2026
Books: Naked Money; Never Enough; The Gift of Fear
Films: Obsession

# April 2026
Books: Nickel and Dimed
Films: Now You See Me: Now You Don't; Hairspray; The Godfather; Wicked: For Good
TV: Malcolm in the Middle S1; Malcolm in the Middle S2

# March 2026
Books: Noise: A Flaw in Human Judgment; Bowling Alone; The Kingdom of Prep; Harry Potter and the Order of the Phoenix (again)
Films: Veronica Mars (movie); The Fantastic Four: First Steps; Gnomeo & Juliet (again); Sherlock Gnomes (again); Matilda (again); The Proposal; Thunderbolts*; An American Tail
TV: Young Sherlock; Hannahversary; Hannah Montana S1; Shameless S1; Shameless S2

# February 2026
Books: Bad Company; The Undoing Project; Algospeak; Think Like a Freak; Thinking, Fast and Slow; The Fault in Our Stars (book)
Films: Marie Antoinette; The Fault in Our Stars (movie)
TV: Veronica Mars S3; Heated Rivalry; Phineas and Ferb S5.2; Wonder Man; Veronica Mars S4; Cunk on Life; The Great British Bake Off S13; The Simpsons S36

# January 2026
Books: Power Failure; My Absolute Darling (unfinished); Barons
Films: The Holdovers (again); Regretting You; Pitch Perfect 2; Archie's Final Project (again); The Gentlemen
TV: Stranger Things S5; Veronica Mars S1; Veronica Mars S2
`;

// Titles in a red box. Put "; " between them, and leave off (again).
// List a show once for all of its seasons (Shameless) or by season (Shameless S1).
const RECOMMENDED = `
Beautiful Boy; Cunk on Cinema; The Perks of Being a Wallflower; Inside; The Great Beanie Baby Bubble;
Cunk on Earth; Bad Blood; The Drama; The Greatest Showman; Spider-Man 2; Flash Boys; Obsession;
Young Sherlock; Matilda; Bowling Alone; Cunk on Life; The Holdovers; Easy A; Club Kid; Tony;
You Can See Everything; Nimrods; Project Hail Mary; The Social Network; Spider-Man: Brand New Day;
The Body; The Queen's Gambit
`;
