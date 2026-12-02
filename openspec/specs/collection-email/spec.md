# collection-email Specification

## Purpose

Lets the owner send an occasional themed email of hand-picked titles, curated as a Plex collection, with a chosen layout and colours, apart from the weekly newsletter.

## Requirements

### Requirement: An email is built from a named Plex collection
The command SHALL take a collection name, match it to collection titles in the movie and TV libraries ignoring letter case, and include every title in the matching collections in the order Plex gives them, movies first when both libraries have one. It SHALL use the collection as it is at the time of the run. When a day is given, the titles and their order SHALL instead follow the twelve-day requirements.

#### Scenario: A movie collection
- **WHEN** the command is run for "naughty list" and the movie library has a "Naughty List" collection of four movies
- **THEN** the email has those four movies, in the collection's order

#### Scenario: The same name in both libraries
- **WHEN** both libraries have a "Holiday Shows" collection
- **THEN** the email has the movie collection's titles, then the TV collection's

### Requirement: A collection that can't be used stops the run
When no collection has the given name, or a matching collection has no titles, the run SHALL fail without writing a page or sending. When no collection has the name, the error SHALL list the names that exist.

#### Scenario: A misspelled name
- **WHEN** the command is run for "Nauhgty List"
- **THEN** it fails, lists the existing collection names, and writes and sends nothing

#### Scenario: One half of a shared name is empty
- **WHEN** the movie "Holiday Shows" collection has titles and the TV one comes back empty
- **THEN** the run fails and nothing is written or sent

### Requirement: The collection supplies the email's words
The collection's summary SHALL be the email's hook line. Showcase and grid SHALL show the collection's title above it; spotlight SHALL show the title only when the summary is empty, in the hook's place. The subject SHALL be the text the owner gives, otherwise "<collection title> on MYFLIX".

#### Scenario: A collection with a summary
- **WHEN** the summary is "Be naughty this Christmas with these classic non-Christmas Christmas movies!"
- **THEN** the email opens with that line

#### Scenario: No summary
- **WHEN** a spotlight email is built from a collection with an empty summary
- **THEN** the collection's title stands where the hook line would

#### Scenario: No subject given
- **WHEN** the command is run for "Naughty List" without a subject
- **THEN** the subject is "Naughty List on MYFLIX"

### Requirement: A sent email greets each reader by name
A sent email SHALL put the reader's first name and a comma before the summary, or "Friend" when the contact has no first name. The browser copy SHALL have no greeting and SHALL start the summary with a capital. An empty summary SHALL get no greeting.

#### Scenario: A named contact
- **WHEN** the summary is "be naughty this Christmas!" and the email reaches a contact named Todd
- **THEN** it reads "Todd, be naughty this Christmas!"

#### Scenario: The browser copy
- **WHEN** the same email is read in the browser
- **THEN** it reads "Be naughty this Christmas!"

### Requirement: Every title links into Plex
Each title SHALL link to its page in Plex's web app on this Plex server, in every layout.

#### Scenario: Pressing Play
- **WHEN** a reader clicks Die Hard's Play button
- **THEN** Plex's web app opens Die Hard on the server

### Requirement: The owner chooses the layout
The command SHALL offer the layouts "spotlight", "showcase" and "grid", using spotlight when none is given, and SHALL refuse any other name. Spotlight SHALL show each title as wide art over a Play button. Showcase SHALL show wide art beside the title, a short blurb and a Play button, alternating sides, art first on a phone. Grid SHALL show the first title large and the rest as poster tiles.

#### Scenario: Spotlight
- **WHEN** a four-movie collection is built with spotlight
- **THEN** the email stacks four wide images, each with its own Play button

#### Scenario: An unknown layout
- **WHEN** the command is given the layout "wall"
- **THEN** it fails, names the three layouts, and writes and sends nothing

### Requirement: Spotlight looks like the owner's earlier email
Spotlight SHALL open with the hook, marked by a red rule, beside oversized ribbon letters "MY" at the right, cut off by the first picture, with no date. Each title SHALL be edge-to-edge art over a red bar, a wide Play button and a divider.

#### Scenario: Opening a spotlight email
- **WHEN** a four-movie collection is sent with spotlight in the dark theme
- **THEN** the hook and the "MY" letters sit above four full-width images, each with its bar, button and divider

### Requirement: The owner chooses the colours
The command SHALL offer the themes "dark", "regular" and "christmas" with any layout, using dark when none is given, and SHALL refuse any other name.

#### Scenario: A Christmas grid
- **WHEN** a collection is built with the grid layout and the christmas theme
- **THEN** the poster grid uses the colours of the Christmas weekly issue

### Requirement: Artwork falls back without dropping a title
Spotlight SHALL use wide artwork that carries the title, in English, from TMDB. When there is none, it SHALL use plain wide artwork with the title written under it. A title with no artwork at all SHALL still appear with its name and Play button, in every layout. The command SHALL print each title that got a fallback.

#### Scenario: No titled artwork
- **WHEN** a movie has wide artwork on TMDB but none with its title
- **THEN** spotlight shows the plain artwork and the title, and the command names the movie

#### Scenario: No TMDB ID
- **WHEN** a title has no TMDB ID in Plex, or is a season or episode
- **THEN** it appears with its name and Play button, and the command names it

### Requirement: A send to subscribers stops when an artwork lookup fails
When looking up a title's artwork fails, as opposed to finding none, the command SHALL print the title and the error. With the send option it SHALL then publish and send nothing; a preview or a test SHALL go ahead.

#### Scenario: TMDB is down during a send
- **WHEN** the send option is used and TMDB answers with an error for Die Hard
- **THEN** the command names Die Hard and the error, and no page or email is produced

#### Scenario: Plex can't read a title
- **WHEN** the send option is used and Plex returns nothing about a title
- **THEN** it counts as a failed lookup and nothing is sent

#### Scenario: An ID TMDB does not know
- **WHEN** TMDB answers that a title's ID is not found
- **THEN** the title is treated as having no artwork, and the send goes ahead

### Requirement: Nothing is sent unless asked
Without a send option the command SHALL only publish a preview page and print its address. A test option SHALL send to the test segment only, and a send option to the subscribers. The command SHALL refuse both together, and SHALL fail without sending when the segment it needs is not configured.

#### Scenario: Preview
- **WHEN** the command is run with neither option
- **THEN** a page is published, its address printed, and no email is sent

#### Scenario: A test
- **WHEN** the command is run with the test option
- **THEN** the email goes to the test segment and not to the subscribers

#### Scenario: No test segment configured
- **WHEN** the test option is used and no test segment is set
- **THEN** the command fails and nothing is sent to anyone

### Requirement: A collection email matches the newsletter's delivery
A sent collection email SHALL come from the newsletter's sender, carry its footer text and an unsubscribe link (spotlight's footer being plain, with no wordmark), and link to a browser copy under `https://myflix.stream/newsletter/` with an unguessable name and no unsubscribe link. When the browser copy can't be saved, nothing SHALL be sent.

#### Scenario: A reader who unsubscribed
- **WHEN** a reader unsubscribed from a weekly issue and a collection email is sent later
- **THEN** they don't receive it

#### Scenario: The page can't be saved
- **WHEN** the browser copy can't be written
- **THEN** no email is sent and the command reports the failure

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
