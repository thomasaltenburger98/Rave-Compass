

## Current Bugs 

1. First start of app 
    - Token refresh error - HTTP 403
    - Text strings must be rendered within a <Text> component -> "Select Your Festival" page


## Design improvements 

1. "Select Your Festival" page 
    - Background image for ADE 
2. Location page 
    - When location permission is granted, button is green with label "Location Enabled".  Improvement: Show the button like here for 1 second, and then fade into button which shows label "Continue" (accent color: techno) and move to next page when pressed. 
3. Event card
    - Heart (like) icon is placed on top of content, sometimes overlapping


## Other stuff 

1. "What is your taste in music?" page 
    - is this data loaded from backend (genre, facets)? -> maybe load these from backend instead & be sure that DB has enough genres and facets (around the same as currently shown on the page)
2. What days - page 
    - Is this data saved into DB? 
    - Will this data be used anywhere? F.e. to pre-select the day-filter ?

4. Event page 
    - Comments: Do not show username, image and likes 
5. Event card
    - Load last three comments from backend 
6. Event rating 
    - If user has already rated, then only change the value of the user. Do not add value like its a completely new rating. Change logic in backend. 



