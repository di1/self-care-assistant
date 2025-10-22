# ADHD Self-Care Assistant 🌟

An AI-powered assistant designed specifically for people with ADHD to manage self-care routines through intelligent reminders, adaptive scheduling, and supportive interventions.

## 🎯 Project Overview

This project was built for the AWS AI Agent Global Hackathon to create a working AI Agent that helps people with ADHD establish and maintain consistent self-care routines. The system uses Amazon Bedrock's Claude AI to provide empathetic, adaptive support tailored to the unique challenges of ADHD.

### Key Features

- **🧠 Intelligent Agent**: Claude-powered AI that understands ADHD challenges and provides personalized support
- **📅 Adaptive Scheduling**: Learns from user patterns to optimize routine timing
- **💬 Crisis Intervention**: Detects distress signals and provides appropriate resources
- **📊 Mood & Energy Tracking**: Monitors patterns to improve routine recommendations
- **🔔 Smart Notifications**: Context-aware reminders that adapt to user state and preferences
- **📱 Responsive Web App**: ADHD-friendly interface with high contrast and clear typography

## 🏗️ Architecture

### AWS Services Used

- **Amazon Bedrock**: Claude 3.5 Sonnet for natural language processing and reasoning
- **Amazon DynamoDB**: User profiles, routines, and interaction history
- **AWS Lambda**: Serverless functions for API endpoints and background processing
- **Amazon API Gateway**: RESTful API for frontend communication
- **Amazon SNS**: Multi-channel notifications (push, SMS, email)
- **Amazon EventBridge**: Scheduled routine reminders
- **Amazon S3**: User assets and frontend hosting
- **AWS CDK**: Infrastructure as Code

### System Components

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   React App     │◄──►│   API Gateway    │◄──►│   Lambda        │
│   (Frontend)    │    │                  │    │   Functions     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                        │
                       ┌──────────────────┐            │
                       │   Amazon         │◄───────────┘
                       │   Bedrock        │
                       │   (Claude AI)    │
                       └──────────────────┘

┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   DynamoDB      │    │   EventBridge    │    │   SNS Topics    │
│   (Data Store)  │    │   (Scheduling)   │    │   (Notifications)│
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- AWS CLI configured
- AWS CDK installed globally
- AWS account with appropriate permissions

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd hackathon-aws
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd frontend && npm install && cd ..
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your AWS settings
   ```

4. **Build the project**
   ```bash
   npm run build
   ```

5. **Deploy infrastructure**
   ```bash
   npm run deploy
   ```

### Development

Start the development environment:

```bash
# Backend and frontend concurrently
npm run dev

# Or individually
npm run dev:backend  # Starts local API server
npm run dev:frontend # Starts React development server
```

### Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Lint code
npm run lint

# Type checking
npm run typecheck
```

## 🧪 Usage Examples

### Creating a Routine

```javascript
const routine = {
  name: "Morning Self-Care",
  category: "morning",
  tasks: [
    {
      name: "Take medication",
      estimatedDuration: 2,
      priority: 1,
      isOptional: false
    },
    {
      name: "Shower",
      estimatedDuration: 15,
      priority: 2,
      isOptional: false
    }
  ],
  schedule: {
    type: "flexible",
    flexibleWindow: {
      start: "07:00",
      end: "09:00"
    },
    frequency: { type: "daily" }
  }
};
```

### Interacting with the AI Agent

```javascript
const response = await chatService.sendMessage(
  userId,
  "I'm feeling overwhelmed with my morning routine",
  {
    mood: 2,
    energy: 3,
    location: "home"
  }
);

console.log(response.message);
// "I understand you're feeling overwhelmed. Let's break down your morning routine into smaller, more manageable steps..."
```

## 🎨 ADHD-Friendly Design

The interface is specifically designed for people with ADHD:

- **High contrast colors** for better focus
- **Clear, consistent typography** (Inter font)
- **Reduced cognitive load** with simplified navigation
- **Progress visualization** to maintain motivation
- **Gentle, non-judgmental language** throughout
- **Flexible interactions** accommodating different attention spans

## 🛡️ Crisis Intervention

The system includes comprehensive crisis detection and intervention:

- **5-level crisis assessment** (mild concern → immediate emergency)
- **Keyword detection** for crisis indicators
- **AI-powered context analysis** using Claude
- **Automatic resource provision** (crisis hotlines, emergency contacts)
- **Escalation protocols** for severe situations
- **Safety planning tools** for ongoing support

## 📊 Hackathon Requirements Compliance

✅ **Large Language Model**: Amazon Bedrock Claude 3.5 Sonnet
✅ **AWS Services**: Bedrock, DynamoDB, Lambda, API Gateway, SNS, EventBridge, S3
✅ **Reasoning & Decision-Making**: Adaptive scheduling, crisis assessment, routine optimization
✅ **Autonomous Capabilities**: Automated reminders, routine adjustments, crisis intervention
✅ **External Integrations**: Notification channels, calendar systems, health resources

## 🔮 Future Enhancements

- **Voice interactions** using Amazon Polly/Lex
- **Wearable device integration** for biometric data
- **Machine learning models** for predictive analytics
- **Telehealth integration** for professional support
- **Family/caregiver dashboard** for support networks
- **Gamification elements** for increased engagement

## 📈 Performance & Scalability

- **Serverless architecture** scales automatically
- **DynamoDB** handles millions of users
- **CDN distribution** for global performance
- **Edge caching** reduces latency
- **Graceful degradation** for offline scenarios

## 🔒 Security & Privacy

- **HIPAA-compliant** data handling
- **End-to-end encryption** for sensitive data
- **Fine-grained IAM permissions**
- **Regular security audits**
- **User data anonymization** options

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **AWS AI Agent Hackathon** organizers
- **ADHD community** for guidance and feedback
- **Anthropic** for Claude AI capabilities
- **Mental health professionals** who provided domain expertise

## 📞 Support

For support or questions:
- Create an issue in this repository
- Email: support@adhd-selfcare.com
- Join our [Discord community](https://discord.gg/adhd-selfcare)

---

**Built with ❤️ for the ADHD community**

*This project demonstrates the power of AI to create meaningful, accessible mental health support tools that can make a real difference in people's daily lives.*# self-care-assistant
