# Project Structure & Organization

## Repository Layout

```
adhd-selfcare-assistant/
├── src/                          # Backend source code
│   ├── lambda/                   # AWS Lambda function handlers
│   │   ├── agent.ts             # Bedrock agent interactions
│   │   ├── routine.ts           # Routine management
│   │   └── reminder.ts          # Scheduled reminders
│   ├── services/                # Business logic services
│   │   ├── bedrock-agent.ts     # AI agent service
│   │   ├── database.ts          # DynamoDB operations
│   │   ├── routine-manager.ts   # Routine logic
│   │   ├── adaptive-scheduler.ts # Learning scheduler
│   │   ├── mood-energy-tracker.ts # Pattern tracking
│   │   ├── crisis-intervention.ts # Safety protocols
│   │   └── notification.ts      # Multi-channel notifications
│   ├── types/                   # TypeScript type definitions
│   │   └── index.ts            # Shared types and interfaces
│   └── index.ts                # Main entry point
├── frontend/                    # React frontend application
│   ├── src/
│   │   ├── components/         # React components
│   │   │   ├── Chat/          # Conversational interface
│   │   │   ├── Dashboard/     # Main dashboard
│   │   │   ├── Onboarding/    # User setup flow
│   │   │   ├── Progress/      # Progress visualization
│   │   │   ├── Routines/      # Routine management
│   │   │   ├── Settings/      # User preferences
│   │   │   └── Layout/        # Common layout components
│   │   ├── contexts/          # React Context providers
│   │   │   ├── UserContext.tsx    # User state management
│   │   │   └── NotificationContext.tsx # Notifications
│   │   ├── services/          # API communication
│   │   │   └── api.ts         # HTTP client and endpoints
│   │   ├── types/             # Frontend type definitions
│   │   │   └── index.ts       # UI-specific types
│   │   ├── App.tsx            # Main React component
│   │   └── index.tsx          # React entry point
│   ├── public/                # Static assets
│   └── package.json           # Frontend dependencies
├── infrastructure/             # AWS CDK infrastructure code
│   ├── app.ts                 # CDK app entry point
│   └── adhd-selfcare-stack.ts # Stack definition
├── tests/                     # Test files
│   ├── services/              # Service layer tests
│   └── setup.ts              # Test configuration
├── package.json              # Root dependencies and scripts
├── tsconfig.json             # Backend TypeScript config
├── cdk.json                  # CDK configuration
└── jest.config.js            # Test configuration
```

## Architectural Patterns

### Backend Architecture
- **Service Layer Pattern**: Business logic separated into focused services
- **Repository Pattern**: Database operations abstracted through service layer
- **Event-Driven**: Lambda functions triggered by API Gateway and EventBridge
- **Dependency Injection**: Services receive dependencies through constructors

### Frontend Architecture
- **Component-Based**: React components organized by feature
- **Context Pattern**: Global state managed through React Context
- **Container/Presenter**: Smart components handle logic, dumb components handle UI
- **Service Layer**: API calls abstracted into service modules

## Naming Conventions

### Files & Directories
- **Backend**: kebab-case for files (`bedrock-agent.ts`)
- **Frontend**: PascalCase for components (`ChatInterface.tsx`)
- **Services**: Descriptive names ending in purpose (`routine-manager.ts`)
- **Types**: Grouped in `index.ts` files for easy imports

### Code Conventions
- **Interfaces**: PascalCase (`User`, `Routine`, `InteractionContext`)
- **Types**: PascalCase for unions (`ADHDChallenge`, `RoutineCategory`)
- **Functions**: camelCase (`processUserInteraction`, `generateReminder`)
- **Constants**: UPPER_SNAKE_CASE (`CRISIS_KEYWORDS`, `DEFAULT_TIMEOUT`)
- **Enums**: PascalCase with descriptive values

## Data Flow Patterns

### API Request Flow
1. **Frontend** → API Gateway → Lambda Handler
2. **Lambda** → Service Layer → DynamoDB/Bedrock
3. **Response** ← Service Layer ← Lambda ← API Gateway ← Frontend

### Event-Driven Flow
1. **EventBridge** → Lambda (scheduled reminders)
2. **Lambda** → Bedrock (generate personalized message)
3. **Lambda** → SNS (send notification)
4. **Lambda** → DynamoDB (log interaction)

### State Management
- **Backend**: Stateless Lambda functions, state in DynamoDB
- **Frontend**: React Context for global state, local state for components
- **Persistence**: DynamoDB for user data, S3 for assets

## Module Dependencies

### Backend Services
- `bedrock-agent.ts` → Core AI functionality, used by all Lambda handlers
- `database.ts` → Data access layer, used by all services
- `routine-manager.ts` → Depends on database, adaptive-scheduler
- `adaptive-scheduler.ts` → Depends on database, mood-energy-tracker
- `crisis-intervention.ts` → Depends on bedrock-agent, notification

### Frontend Components
- `App.tsx` → Root component, provides contexts
- `Dashboard/` → Uses UserContext, displays progress and routines
- `Chat/` → Uses UserContext, communicates with agent API
- `Onboarding/` → Standalone flow, minimal dependencies

## Configuration Management

### Environment Variables
- **Backend**: AWS resource names (table names, bucket names, topic ARNs)
- **Frontend**: API endpoints, feature flags
- **Infrastructure**: Account/region settings via CDK context

### Type Safety
- **Shared Types**: Duplicated between backend/frontend for independence
- **API Contracts**: Strongly typed request/response interfaces
- **Database Models**: TypeScript interfaces matching DynamoDB schema

## Testing Strategy

### Backend Testing
- **Unit Tests**: Service layer functions with mocked dependencies
- **Integration Tests**: Lambda handlers with local DynamoDB
- **Coverage**: Focus on business logic, not AWS SDK calls

### Frontend Testing
- **Component Tests**: React Testing Library for UI components
- **Context Tests**: Test state management and side effects
- **API Tests**: Mock API responses for service layer

## Development Guidelines

### Adding New Features
1. **Types First**: Define interfaces in `/src/types/index.ts`
2. **Service Layer**: Implement business logic in appropriate service
3. **Lambda Handler**: Create or update handler for API endpoints
4. **Frontend Component**: Build UI component with proper typing
5. **Tests**: Add unit tests for service logic

### Code Organization Rules
- **Single Responsibility**: Each service handles one domain area
- **Dependency Direction**: Services depend on abstractions, not implementations
- **Error Handling**: Consistent error patterns across all layers
- **Logging**: Structured logging for debugging and monitoring