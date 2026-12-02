# Spec Delta

## MODIFIED Requirements

### Requirement: An email is built from a named Plex collection
The command SHALL take a collection name, match it to collection titles in the movie and TV libraries ignoring letter case, and include every title in the matching collections in the order Plex gives them, movies first when both libraries have one. It SHALL use the collection as it is at the time of the run. When a day is given, the titles and their order SHALL instead follow the twelve-day requirements.

#### Scenario: A movie collection
- **WHEN** the command is run for "naughty list" and the movie library has a "Naughty List" collection of four movies
- **THEN** the email has those four movies, in the collection's order

#### Scenario: The same name in both libraries
- **WHEN** both libraries have a "Holiday Shows" collection
- **THEN** the email has the movie collection's titles, then the TV collection's

## ADDED Requirements

### Requirement: A day option sends one day of twelve
The command SHALL take an optional day from 1 to 12 and refuse any other value. Day N SHALL hold N titles, following the song: day 1 the first title, day 2 the next two, and so on, so day N holds titles N(N-1)/2+1 to N(N+1)/2 of the collection's order.

#### Scenario: Day 3
- **WHEN** the command is run with day 3
- **THEN** the email has titles 4, 5 and 6 of the order, and nothing else

#### Scenario: Day 12
- **WHEN** the command is run with day 12 for a collection of 78 titles
- **THEN** the email has titles 67 to 78

#### Scenario: A day out of range
- **WHEN** the command is run with day 13 or day 0
- **THEN** it fails, says the day must be 1 to 12, and writes and sends nothing

### Requirement: Shows are spread through the twelve days
With a day, the command SHALL weave the movie and TV collections into one order that spreads the shows evenly among the movies, keeping each library's own Plex order. When only one library has the collection, its order SHALL be used as is.

#### Scenario: Twice as many movies as shows
- **WHEN** the collection has 52 movies and 26 shows
- **THEN** every run of three titles in the order has two movies and one show, so day 12 has eight movies and four shows

#### Scenario: Each library's order is kept
- **WHEN** the TV collection lists Shows A, B and C in that order
- **THEN** A comes before B and B before C in the woven order

#### Scenario: Movies only
- **WHEN** only the movie library has the collection
- **THEN** the order is the movie collection's Plex order

### Requirement: A day's send needs the full 78 titles
With a day and the send option, the command SHALL refuse to publish or send while the collection holds fewer than 78 titles, and SHALL say how many it has. A preview or a test SHALL go ahead with fewer, printing how many are missing, and SHALL fail without writing or sending when the day has no titles at all. Titles after the 78th SHALL be left out of every day.

#### Scenario: Sending short
- **WHEN** the send option is used for day 1 and the collection holds 70 titles
- **THEN** the command fails, says it has 70 of 78, and publishes and sends nothing

#### Scenario: Testing short
- **WHEN** the test option is used for day 3 and the collection holds 40 titles
- **THEN** day 3's email goes to the test segment and the command says 38 titles are missing

#### Scenario: A day past the end
- **WHEN** a preview of day 12 is asked for and the collection holds 40 titles
- **THEN** the command fails, saying day 12 has no titles, and writes nothing

#### Scenario: More than 78
- **WHEN** the collection holds 80 titles
- **THEN** titles 79 and 80 of the woven order appear on no day

### Requirement: A day's email names the day
With a day and no subject given, the subject SHALL be "On the <ordinal> day of Christmas, MYFLIX gave to me...", with the ordinals 1st, 2nd, 3rd and 4th to 12th. A subject the owner gives SHALL still win. The hook SHALL still be the collection's summary.

#### Scenario: Day 2
- **WHEN** day 2 is sent with no subject given
- **THEN** the subject is "On the 2nd day of Christmas, MYFLIX gave to me..."

#### Scenario: Day 11
- **WHEN** day 11 is sent with no subject given
- **THEN** the subject is "On the 11th day of Christmas, MYFLIX gave to me..."

### Requirement: The twelve days send themselves
A timer on the server SHALL send "Holiday Shows" to the subscribers at 08:00 Pacific on each day from December 14 to 25, as day 1 on the 14th through day 12 on the 25th, in the spotlight layout and christmas theme. A run that fails SHALL be tried again an hour later, at most three more times.

#### Scenario: December 16
- **WHEN** the timer fires at 08:00 Pacific on December 16
- **THEN** day 3 of "Holiday Shows" goes to the subscribers in spotlight and christmas colours

#### Scenario: TMDB down at 8
- **WHEN** the 08:00 run on December 18 fails because an artwork lookup fails
- **THEN** day 5 is tried again at about 09:00, and up to two more times after that if it keeps failing

#### Scenario: Outside the twelve days
- **WHEN** it is December 26 or any day before December 14
- **THEN** the timer sends nothing
