# TODO List - Space Adventure Game

## Immediate Tasks
- [x] Create project folder structure
- [x] Initialize package.json with required dependencies
- [x] Set up basic Express.js server
- [x] Create HTML template with TailwindCSS
- [x] Implement UI mockup with fake data
- [x] Add dark space theme with retro sci-fi styling
- [x] Create resizable chat system
- [x] Add stats grid with popper tooltips
- [x] Implement real-time clock (EST)
- [x] Add timer displays for turn and awareness replenishment
- [ ] Update UI to reflect new stat card layout (location + cargo/crew + tasks)
- [ ] Install dependencies and test the mockup

## Core Game Mechanics - Priority

### Player Systems
- [ ] Random starting planet assignment (Xesice, Yimiwe, or Xakobu)
- [ ] Player location tracking (system/planet/moon/port)
- [ ] Mining system (1 turn = 1 ton, 20-60 second random timing)
- [ ] Mining tool levels (level 2 = 2 tons per turn, etc.)
- [ ] Active task tracking and display
- [ ] Karma system effects on port access

### Port Systems
- [ ] Port data structure separate from universe JSON
- [ ] 1 credit docking/service fee system
- [ ] Port credits vs player credits separation
- [ ] Port capacity limits and upgrade system
- [ ] Karma-based access control (negative karma = permission required)
- [ ] Port ownership and upgrade mechanics

### Ship Systems
- [ ] Peeler ship upgrade levels (mining, cargo, fuel, engine)
- [ ] Ship speed levels (1-10) with fuel consumption scaling
- [ ] Cargo vs fuel vs engine balance choices
- [ ] Ship customization and build variety

## Future Features - Advanced

### Trading & Economy (Question 4)
- [ ] Dynamic market system with planet-specific pricing
- [ ] Trade route optimization
- [ ] Supply/demand economics
- [ ] Market fluctuations based on player activity

### Travel & Physics (Question 5)
- [ ] Fuel consumption based on distance and ship specs
- [ ] Travel time calculations
- [ ] Engine power vs fuel efficiency mechanics
- [ ] Interplanetary navigation system

### Environment Effects (Question 6)
- [ ] Gravity effects on landing/operations (initialized but not active)
- [ ] Atmospheric requirements and equipment
- [ ] Environmental hazards and protection systems
- [ ] Planet-specific operational challenges

### Colony Management (Question 7)
- [ ] Colony establishment on uninhabited planets
- [ ] Colonist transport and management
- [ ] Colony success/failure mechanics with karma effects
- [ ] Passive income from successful colonies
- [ ] Colonist population growth and resource needs

### Faction System (Question 8)
- [ ] Three player factions: Government, Companies, Factions
- [ ] Three NPC/alien groups with AI behavior
- [ ] Faction reputation and diplomatic systems
- [ ] Territory control and faction warfare
- [ ] Political missions and faction-specific gameplay

### Combat & Warfare (Question 10)
- [ ] Pirate encounters and defense systems
- [ ] Alien creature threats
- [ ] NPC faction competition
- [ ] Player vs player combat mechanics
- [ ] Territorial disputes and skirmishes

### Solar System Mechanics
- [ ] Resource depletion and system lifecycle
- [ ] Solar system destruction/regeneration algorithm
- [ ] Torpedo system implementation:
  - [ ] Armageddon Torpedo (destroy entire system)
  - [ ] Alpha Torpedo (create large solar system)
  - [ ] Genesis Torpedo (create medium solar system)
  - [ ] Omega Torpedo (create small solar system)
- [ ] Dynamic universe generation algorithm

## Technical Infrastructure

### Database Design
- [x] Database schema design and creation
- [x] User authentication system (register/login)
- [x] Session management with Express sessions
- [x] PostgreSQL connection setup
- [x] User registration and login endpoints
- [x] Database setup automation script
- [ ] Player table schema implementation
- [ ] Ship configurations and upgrades
- [ ] Port ownership and upgrade tracking
- [ ] Colony and population management
- [ ] Faction and reputation systems
- [ ] Mining and resource tracking

### Real-time Features
- [ ] WebSocket implementation for real-time updates
- [ ] Mining operation timers and notifications
- [ ] Chat system enhancements
- [ ] Multi-player interaction systems

### Admin Tools
- [ ] Admin panel for universe JSON editing
- [ ] Solar system name customization tools
- [ ] Player management interface
- [ ] Economy monitoring and adjustment tools

## Security & Performance
- [ ] Input sanitization for all player inputs
- [ ] SQL injection prevention
- [ ] XSS protection
- [ ] Rate limiting for API endpoints
- [ ] CSRF protection
- [ ] Performance optimization for large universe data

---
*Created: August 2, 2025*
*Last updated: August 2, 2025*

---
*Created: August 2, 2025*
*Last updated: August 2, 2025*
