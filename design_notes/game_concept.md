# Space Adventure Game - Design Document

## Game Overview
- **Type**: Text-based, web-based, turn-based, multiplayer space adventure game
- **Platform**: Web browser
- **Architecture**: Client-server with real-time chat
- **Target**: MVP (Minimum Viable Product)

## Core Gameplay Elements

### Player Stats Grid (2x4 layout)
**Top Row:**
1. **Credits** - Starting: 2,000 (US format with commas, no decimals)
2. **Turns** - Starting: 2,000 daily max (replenish formula: max_turns/24 rounded up, every hour on the hour)
3. **Awareness** - Starting: 100 (replenishes 1 point every 15 minutes: :15, :30, :45, :00)
4. **Karma** - Starting: 0 (can be positive/negative)

**Bottom Row:**
5. **Solar System** - All players start in same system
6. **Ship Type & Name** - Default: "Peeler" + custom name (24 char max)
7. **Cargo** - Format: "used/available"
8. **Crew** - Format: "current/maximum"

### Stats Mechanics
- **Cards**: Slight rounded corners with popper tooltips
- **Timers**: Individual timers displayed on relevant stats
- **Tooltips**: Hover to show replenishment time remaining
- **Turn Replenishment**: Every hour on the hour, amount = ceiling(max_turns/24)
- **Awareness Replenishment**: 1 point every 15 minutes on quarter hours

### Ship Details
- **Default Ship**: "Peeler"
  - Can "scrape" elements from celestial bodies
  - Small and speedy for quick escapes
  - Speed/maneuverability TBD

### Player Registration
- Custom username (referred to as "Captain <username>")
- Custom ship name (up to 24 characters)
- All players start with same stats and ship type

## UI Layout
- **Header**: "Space Game" (top center, Bleeding Cowboy font)
- **Clock**: EST time (HH:MM:SS, 24-hour format) - positioned on left side
- **Stats Grid**: 2x4 layout spanning almost full width (with margins for style)
- **Action Icons**: Row of game action icons below stats, spanning full width
- **Chat System**: 
  - Sticky tab on bottom right corner
  - Resizable popup window (1/4 screen height × 1/4 screen width)
  - Chat history area (top) + input area (bottom 2 line heights)
- **Main Content**: Empty for now (future game content)

## Visual Design
- **Theme**: Dark space theme, retro sci-fi styling
- **Typography**: Bleeding Cowboy font for titles and accents, block characters
- **Stats Cards**: Slight rounded corners with popper tooltips
- **Target Platform**: PC browser primary (mobile browser secondary)

## Technology Stack
- **Frontend**: Alpine.js, Toasted.js, Popper.js, TailwindCSS
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL
- **Additional**: Security and aesthetic libraries TBD
- **Build**: No standard build tools (simple MVP approach)

## Authentication
- User registration system
- Login functionality
- Session management

## Database Schema (TBD)
- Players table
- Game state management
- Chat history
- Ship configurations

---
*Document created: August 2, 2025*
*Last updated: August 2, 2025*
