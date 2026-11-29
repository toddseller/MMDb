# collection-email Specification

## Purpose

Lets the owner send an occasional themed email of hand-picked titles, curated as a Plex collection, with a chosen layout and colours, apart from the weekly newsletter.

## Requirements

### Requirement: An email is built from a named Plex collection
The command SHALL take a collection name, match it to collection titles in the movie and TV libraries ignoring letter case, and include every title in the matching collections in the order Plex gives them, movies first when both libraries have one. It SHALL use the collection as it is at the time of the run.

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
