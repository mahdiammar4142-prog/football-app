<img width="531" height="674" alt="image" src="https://github.com/user-attachments/assets/8a21f39c-5bff-4cf5-9a58-e79f5b0c0520" /># Football App

Cross-platform football match app built with Expo + React Native (Web, Android, iOS).

## Overview

This app helps players discover and organize football matches in Lebanon, with host-managed join flow and formation-based team positioning.

## Features

- Discover published matches by format and date
- Create matches with:
  - format (`5v5`, `6v6`, `7v7`, `8v8`, `11v11`)
  - formation
  - stadium and start time
- Request to join by selecting:
  - team (Team 1 / Team 2)
  - exact position slot on a field map
- Host controls:
  - approve/reject requests
  - close/delete hosted games
  - remove participants
- Participant controls:
  - leave joined game
  - cancel pending request
- Match details:
  - required/filled positions
  - team field visualization
- Match chat:
  - available only to host and accepted participants
- Nearby stadium map support

## Tech Stack

- **Frontend:** Expo, React Native, Expo Router
- **Backend (current app):** Firebase Auth + Firestore
- **Validation:** Zod
- **Date/time:** dayjs

## Project Structure

- `app/` - routes and screens
- `src/components/` - reusable UI components
- `src/services/` - app services (auth, games, profiles, stadiums)
- `src/constants/` - formations, stadium seeds, field image config
- `firebase/` - Firestore rules and indexes

## Getting Started

### 1) Install dependencies

```bash
npm install
