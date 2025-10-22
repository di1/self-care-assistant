# Technology Stack & Build System

## Architecture
Serverless, event-driven architecture using AWS services with TypeScript throughout.

### System Architecture Overview

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[React Web App]
        Mobile[Future Mobile Apps]
    end
    
    subgraph "API Layer"
        APIGW[API Gateway]
        CORS[CORS Handler]
    end
    
    subgraph "Compute Layer"
        AgentLambda[Agent Lambda<br/>Bedrock Interactions]
        RoutineLambda[Routine Lambda<br/>CRUD Operations]
        ReminderLambda[Reminder Lambda<br/>Scheduled Tasks]
    end
    
    subgraph "AI/ML Layer"
        Bedrock[Amazon Bedrock<br/>Claude 3.5 Sonnet]
    end
    
    subgraph "Data Layer"
        UsersDB[(Users Table<br/>DynamoDB)]
        RoutinesDB[(Routines Table<br/>DynamoDB)]
        InteractionsDB[(Interactions Table<br/>DynamoDB)]
        S3[S3 Bucket<br/>User Assets]
    end
    
    subgraph "Event & Notification Layer"
        EventBridge[EventBridge<br/>Scheduled Events]
        SNS[SNS Topics<br/>Notifications]
    end
    
    UI --> APIGW
    Mobile --> APIGW
    APIGW --> CORS
    CORS --> AgentLambda
    CORS --> RoutineLambda
    
    AgentLambda --> Bedrock
    AgentLambda --> UsersDB
    AgentLambda --> InteractionsDB
    
    RoutineLambda --> UsersDB
    RoutineLambda --> RoutinesDB
    RoutineLambda --> S3
    
    EventBridge --> ReminderLambda
    ReminderLambda --> RoutinesDB
    ReminderLambda --> SNS
    ReminderLambda --> Bedrock
    
    style Bedrock fill:#ff9999
    style UsersDB fill:#99ccff
    style RoutinesDB fill:#99ccff
    style InteractionsDB fill:#99ccff
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant User as User (React App)
    participant API as API Gateway
    participant Agent as Agent Lambda
    participant Bedrock as Amazon Bedrock
    participant DB as DynamoDB
    participant SNS as SNS Topics
    
    Note over User,SNS: User Interaction Flow
    
    User->>API: Send message with context
    API->>Agent: Route to agent handler
    Agent->>DB: Fetch user profile & history
    DB-->>Agent: Return user data
    Agent->>Bedrock: Process with AI (Claude)
    Bedrock-->>Agent: Return AI response
    Agent->>DB: Store interaction
    Agent-->>API: Return response + suggestions
    API-->>User: Display AI response
    
    Note over User,SNS: Crisis Detection Flow
    
    Agent->>Agent: Detect crisis indicators
    alt Crisis Detected
        Agent->>SNS: Trigger crisis protocol
        SNS->>User: Send emergency resources
        Agent->>DB: Log crisis event
    end
    
    Note over User,SNS: Scheduled Reminder Flow
    
    loop Every 15 minutes
        EventBridge->>ReminderLambda: Trigger check
        ReminderLambda->>DB: Query due routines
        ReminderLambda->>Bedrock: Generate personalized reminder
        ReminderLambda->>SNS: Send notification
        SNS->>User: Deliver reminder
    end
```

## Core Technologies

### Backend
- **Runtime**: Node.js 18+
- **Language**: TypeScript with strict mode enabled
- **AI/ML**: Amazon Bedrock (Claude 3.5 Sonnet)
- **Database**: Amazon DynamoDB (NoSQL)
- **API**: AWS Lambda + API Gateway (REST)
- **Notifications**: Amazon SNS (multi-channel)
- **Scheduling**: Amazon EventBridge
- **Storage**: Amazon S3
- **Infrastructure**: AWS CDK (Infrastructure as Code)

### Frontend
- **Framework**: React 18 with TypeScript
- **UI Library**: Material-UI (@mui/material)
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Routing**: React Router v6
- **Charts**: Recharts
- **Animations**: Framer Motion

### Development Tools
- **Package Manager**: npm
- **Bundler**: React Scripts (Create React App)
- **Testing**: Jest + ts-jest
- **Linting**: ESLint with TypeScript rules
- **Type Checking**: TypeScript compiler

## Common Commands

### Development
```bash
# Install dependencies
npm install
cd frontend && npm install && cd ..

# Start development environment
npm run dev                    # Both backend and frontend
npm run dev:backend           # Backend only (nodemon + ts-node)
npm run dev:frontend          # Frontend only (React dev server)

# Type checking
npm run typecheck             # Backend
cd frontend && npm run typecheck  # Frontend
```

### Building
```bash
# Build everything
npm run build

# Build individually
npm run build:backend         # TypeScript compilation
npm run build:frontend        # React production build
```

### Testing & Quality
```bash
# Run tests
npm test                      # Backend tests (Jest)
cd frontend && npm test       # Frontend tests (React Testing Library)

# Linting
npm run lint                  # Backend ESLint
cd frontend && npm run lint   # Frontend ESLint
```

### Deployment
```bash
# Deploy to AWS
npm run deploy               # CDK deploy (requires AWS CLI configured)

# CDK commands
npx cdk synth               # Generate CloudFormation
npx cdk diff                # Show deployment diff
npx cdk destroy             # Tear down stack
```

## Code Style & Standards

### TypeScript Configuration
- **Target**: ES2020 for backend, ES5 for frontend
- **Strict mode**: Enabled across all projects
- **Module system**: CommonJS (backend), ESNext (frontend)
- **Source maps**: Enabled for debugging

### ESLint Rules
- **Backend**: Strict TypeScript rules, explicit return types encouraged
- **Frontend**: React-specific rules, relaxed for development
- **Common**: No unused variables, consistent casing

### File Organization
- **Monorepo structure**: Backend in root, frontend in `/frontend`
- **Shared types**: Duplicated between backend and frontend for independence
- **Lambda functions**: Separate files in `/src/lambda`
- **Services**: Business logic in `/src/services`
- **Infrastructure**: CDK code in `/infrastructure`

## AWS Services Integration

### Bedrock
- **Model**: Claude 3.5 Sonnet (anthropic.claude-3-5-sonnet-20241022-v2:0)
- **API**: InvokeModel with Converse API
- **Prompt Engineering**: System prompts for ADHD-specific responses

### DynamoDB
- **Tables**: Users, Routines, Interactions
- **Billing**: Pay-per-request mode
- **Access**: AWS SDK v3 with DynamoDB Document Client

### Lambda
- **Runtime**: Node.js 18.x
- **Timeout**: 2-5 minutes depending on function
- **Environment**: Table names and ARNs via environment variables
- **Permissions**: Fine-grained IAM roles per function

### Infrastructure & Deployment Architecture

```mermaid
graph TB
    subgraph "Development Environment"
        DevMachine[Developer Machine]
        LocalReact[React Dev Server<br/>:3000]
        LocalAPI[Nodemon Backend<br/>:3001]
    end
    
    subgraph "AWS Cloud Infrastructure"
        subgraph "CDK Stack: ADHDSelfCareStack"
            subgraph "Compute"
                Lambda1[Agent Function<br/>5min timeout]
                Lambda2[Routine Function<br/>3min timeout]
                Lambda3[Reminder Function<br/>2min timeout]
            end
            
            subgraph "API & Routing"
                APIGW[API Gateway<br/>REST API]
                CORS[CORS Configuration]
            end
            
            subgraph "Data Storage"
                Users[(Users Table<br/>userId PK)]
                Routines[(Routines Table<br/>userId PK, routineId SK)]
                Interactions[(Interactions Table<br/>userId PK, timestamp SK)]
                Assets[S3 Bucket<br/>User Assets]
            end
            
            subgraph "AI & ML"
                Bedrock[Amazon Bedrock<br/>Claude 3.5 Sonnet]
            end
            
            subgraph "Events & Notifications"
                EventBridge[EventBridge Rule<br/>15min schedule]
                SNSTopic[SNS Topic<br/>Multi-channel notifications]
            end
            
            subgraph "Security & Access"
                IAMRole[Lambda Execution Role<br/>Fine-grained permissions]
                BedrockPolicy[Bedrock Access Policy]
                DynamoPolicy[DynamoDB Access Policy]
                S3Policy[S3 Access Policy]
                SNSPolicy[SNS Publish Policy]
            end
            
            subgraph "Frontend Hosting"
                S3Web[S3 Static Website]
                CloudFront[CloudFront CDN<br/>Global Distribution]
            end
        end
    end
    
    subgraph "CI/CD Pipeline"
        GitHub[GitHub Repository]
        CDKDeploy[CDK Deploy<br/>npm run deploy]
        CloudFormation[CloudFormation<br/>Stack Management]
    end
    
    DevMachine --> GitHub
    GitHub --> CDKDeploy
    CDKDeploy --> CloudFormation
    CloudFormation --> Lambda1
    CloudFormation --> Lambda2
    CloudFormation --> Lambda3
    CloudFormation --> APIGW
    CloudFormation --> Users
    CloudFormation --> Routines
    CloudFormation --> Interactions
    CloudFormation --> Assets
    CloudFormation --> EventBridge
    CloudFormation --> SNSTopic
    CloudFormation --> S3Web
    CloudFormation --> CloudFront
    
    APIGW --> Lambda1
    APIGW --> Lambda2
    EventBridge --> Lambda3
    
    Lambda1 --> Bedrock
    Lambda1 --> Users
    Lambda1 --> Interactions
    Lambda2 --> Users
    Lambda2 --> Routines
    Lambda2 --> Assets
    Lambda3 --> Routines
    Lambda3 --> SNSTopic
    Lambda3 --> Bedrock
    
    IAMRole --> BedrockPolicy
    IAMRole --> DynamoPolicy
    IAMRole --> S3Policy
    IAMRole --> SNSPolicy
    
    Lambda1 -.-> IAMRole
    Lambda2 -.-> IAMRole
    Lambda3 -.-> IAMRole
    
    LocalReact -.-> LocalAPI
    S3Web --> CloudFront
    
    style Bedrock fill:#ff9999
    style CloudFront fill:#99ff99
    style IAMRole fill:#ffcc99
```

### Service Layer Architecture

```mermaid
graph TB
    subgraph "Lambda Handlers"
        AgentHandler[agent.ts<br/>Chat & AI Interactions]
        RoutineHandler[routine.ts<br/>Routine Management]
        ReminderHandler[reminder.ts<br/>Scheduled Reminders]
    end
    
    subgraph "Service Layer"
        BedrockService[BedrockAgentService<br/>AI Processing]
        DatabaseService[DatabaseService<br/>Data Access]
        RoutineManager[RoutineManager<br/>Business Logic]
        AdaptiveScheduler[AdaptiveScheduler<br/>Learning Algorithm]
        MoodTracker[MoodEnergyTracker<br/>Pattern Analysis]
        CrisisService[CrisisIntervention<br/>Safety Protocols]
        NotificationService[NotificationService<br/>Multi-channel Alerts]
    end
    
    subgraph "External Services"
        DynamoDB[(DynamoDB)]
        Bedrock[Amazon Bedrock]
        SNS[Amazon SNS]
        S3[Amazon S3]
    end
    
    AgentHandler --> BedrockService
    AgentHandler --> DatabaseService
    AgentHandler --> CrisisService
    
    RoutineHandler --> RoutineManager
    RoutineHandler --> DatabaseService
    
    ReminderHandler --> AdaptiveScheduler
    ReminderHandler --> NotificationService
    ReminderHandler --> BedrockService
    
    BedrockService --> Bedrock
    DatabaseService --> DynamoDB
    RoutineManager --> AdaptiveScheduler
    RoutineManager --> MoodTracker
    AdaptiveScheduler --> MoodTracker
    CrisisService --> NotificationService
    NotificationService --> SNS
    DatabaseService --> S3
    
    style BedrockService fill:#ffcc99
    style CrisisService fill:#ff9999
    style AdaptiveScheduler fill:#99ff99
```

### Frontend Component Architecture

```mermaid
graph TB
    subgraph "App Shell"
        App[App.tsx<br/>Root Component]
        Router[React Router<br/>Navigation]
    end
    
    subgraph "Context Providers"
        UserContext[UserContext<br/>User State]
        NotificationContext[NotificationContext<br/>Alerts & Messages]
    end
    
    subgraph "Feature Components"
        Dashboard[Dashboard/<br/>Main Overview]
        Chat[Chat/<br/>AI Conversation]
        Routines[Routines/<br/>Routine Management]
        Progress[Progress/<br/>Analytics & Charts]
        Settings[Settings/<br/>User Preferences]
        Onboarding[Onboarding/<br/>Initial Setup]
    end
    
    subgraph "Layout Components"
        Header[Header<br/>Navigation Bar]
        Sidebar[Sidebar<br/>Quick Actions]
        Layout[Layout<br/>Common Structure]
    end
    
    subgraph "Services"
        APIService[api.ts<br/>HTTP Client]
        LocalStorage[localStorage<br/>Offline Data]
    end
    
    App --> Router
    App --> UserContext
    App --> NotificationContext
    
    Router --> Dashboard
    Router --> Chat
    Router --> Routines
    Router --> Progress
    Router --> Settings
    Router --> Onboarding
    
    Dashboard --> Layout
    Chat --> Layout
    Routines --> Layout
    Progress --> Layout
    Settings --> Layout
    
    Layout --> Header
    Layout --> Sidebar
    
    Dashboard --> APIService
    Chat --> APIService
    Routines --> APIService
    Progress --> APIService
    Settings --> APIService
    
    UserContext --> LocalStorage
    APIService --> UserContext
    
    style UserContext fill:#99ccff
    style Chat fill:#ffcc99
    style Dashboard fill:#99ff99
```

## Development Workflow
1. **Local Development**: Use nodemon for backend, React dev server for frontend
2. **Type Safety**: Run typecheck before commits
3. **Testing**: Jest for unit tests, focus on service layer
4. **Deployment**: CDK for infrastructure, automated via CI/CD
5. **Monitoring**: CloudWatch logs and metrics