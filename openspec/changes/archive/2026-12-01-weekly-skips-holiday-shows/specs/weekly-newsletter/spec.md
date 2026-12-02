# Spec Delta

## ADDED Requirements

### Requirement: Holiday Shows titles are left out of the issue
The issue SHALL leave out every movie in the "Holiday Shows" collection and every show in it, with that show's seasons and episodes. A week whose additions are all left out SHALL send no issue. When the collection can't be read, the issue SHALL go out with nothing left out and the run SHALL print a warning.

#### Scenario: A holiday movie added this week
- **WHEN** Krampus and Get Carter were added this week and Krampus is in "Holiday Shows"
- **THEN** the issue lists Get Carter and not Krampus

#### Scenario: Episodes of a show in the collection
- **WHEN** two episodes of The Santa Clauses were added and the show is in the TV "Holiday Shows" collection
- **THEN** the issue has no card for The Santa Clauses

#### Scenario: Only holiday titles this week
- **WHEN** every title added this week is in "Holiday Shows"
- **THEN** no page is written and no email is sent

#### Scenario: The collection is gone
- **WHEN** no collection is called "Holiday Shows"
- **THEN** the issue lists every addition and the run prints a warning naming the collection
