# Office Days Calculator - Hybrid Work Assistant

A Svelte-based web application to help hybrid workers track and plan their required office days based on company policies.

## Features

- **Progress Tracking**: Track your office days vs. required days with visual progress bars
- **Multiple Policies**: Support for simple, minimum, maximum, range, and OR policies
- **Calendar**: Interactive calendar to mark office days, vacations, and holidays
- **Planning Tools**: 
  - Catch-up calculator to see if you're behind schedule
  - Suggested schedule generator
  - Export to Google Calendar (ICS format)
- **Custom Date Ranges**: Support for rolling periods and custom date ranges
- **Local Storage**: All data is saved locally and persists between sessions
- **Data Export/Import**: Backup and restore your data

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Usage

1. **Policies Tab**: Add your company policies (e.g., "2 times per quarter")
2. **Calendar Tab**: Mark your office days, vacations, and holidays
3. **Dashboard Tab**: View your progress and see if you're on track
4. **Planning Tab**: 
   - Use catch-up calculator to see if you need to work more days
   - Generate suggested schedules based on your policies
   - Export suggested schedules to Google Calendar
5. **Settings Tab**: Configure date ranges, working days, and manage data

## Technology Stack

- **Svelte 4**: Frontend framework
- **Vite**: Build tool and dev server
- **LocalStorage**: Data persistence

## License

MIT
