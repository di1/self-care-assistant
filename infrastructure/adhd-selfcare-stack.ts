import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class ADHDSelfCareStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Tables
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: 'adhd-users',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const routinesTable = new dynamodb.Table(this, 'RoutinesTable', {
      tableName: 'adhd-routines',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'routineId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const interactionsTable = new dynamodb.Table(this, 'InteractionsTable', {
      tableName: 'adhd-interactions',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // S3 Bucket for user assets
    const assetsBucket = new s3.Bucket(this, 'AssetsBucket', {
      bucketName: 'adhd-selfcare-assets',
      versioned: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
        },
      ],
    });

    // SNS Topic for notifications
    const notificationTopic = new sns.Topic(this, 'NotificationTopic', {
      topicName: 'adhd-notifications',
    });

    // IAM Role for Lambda functions
    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
      inlinePolicies: {
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'bedrock:InvokeModel',
                'bedrock:InvokeModelWithResponseStream',
                'bedrock:GetFoundationModel',
                'bedrock:ListFoundationModels',
                'bedrock-agent:*'
              ],
              resources: ['*'],
            }),
          ],
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'dynamodb:GetItem',
                'dynamodb:PutItem',
                'dynamodb:UpdateItem',
                'dynamodb:DeleteItem',
                'dynamodb:Query',
                'dynamodb:Scan',
              ],
              resources: [
                usersTable.tableArn,
                routinesTable.tableArn,
                interactionsTable.tableArn,
              ],
            }),
          ],
        }),
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [`${assetsBucket.bucketArn}/*`],
            }),
          ],
        }),
        SNSAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['sns:Publish'],
              resources: [notificationTopic.topicArn],
            }),
          ],
        }),
      },
    });

    // Lambda Functions
    const agentFunction = new lambda.Function(this, 'AgentFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'agent.handler',
      code: lambda.Code.fromAsset('dist/lambda'),
      role: lambdaRole,
      environment: {
        USERS_TABLE: usersTable.tableName,
        ROUTINES_TABLE: routinesTable.tableName,
        INTERACTIONS_TABLE: interactionsTable.tableName,
        ASSETS_BUCKET: assetsBucket.bucketName,
        NOTIFICATION_TOPIC: notificationTopic.topicArn,
      },
      timeout: cdk.Duration.minutes(5),
    });

    const routineFunction = new lambda.Function(this, 'RoutineFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'routine.handler',
      code: lambda.Code.fromAsset('dist/lambda'),
      role: lambdaRole,
      environment: {
        USERS_TABLE: usersTable.tableName,
        ROUTINES_TABLE: routinesTable.tableName,
        INTERACTIONS_TABLE: interactionsTable.tableName,
        NOTIFICATION_TOPIC: notificationTopic.topicArn,
      },
      timeout: cdk.Duration.minutes(3),
    });

    const reminderFunction = new lambda.Function(this, 'ReminderFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'reminder.handler',
      code: lambda.Code.fromAsset('dist/lambda'),
      role: lambdaRole,
      environment: {
        USERS_TABLE: usersTable.tableName,
        ROUTINES_TABLE: routinesTable.tableName,
        NOTIFICATION_TOPIC: notificationTopic.topicArn,
      },
      timeout: cdk.Duration.minutes(2),
    });

    // API Gateway
    const api = new apigateway.RestApi(this, 'ADHDSelfCareAPI', {
      restApiName: 'ADHD Self-Care Assistant API',
      description: 'API for ADHD self-care routine management',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key'],
      },
    });

    // API Resources
    const agentResource = api.root.addResource('agent');
    agentResource.addMethod('POST', new apigateway.LambdaIntegration(agentFunction));

    const routinesResource = api.root.addResource('routines');
    routinesResource.addMethod('GET', new apigateway.LambdaIntegration(routineFunction));
    routinesResource.addMethod('POST', new apigateway.LambdaIntegration(routineFunction));
    routinesResource.addMethod('PUT', new apigateway.LambdaIntegration(routineFunction));

    const userResource = routinesResource.addResource('{userId}');
    userResource.addMethod('GET', new apigateway.LambdaIntegration(routineFunction));

    // EventBridge Rules for scheduled reminders
    const reminderRule = new events.Rule(this, 'ReminderRule', {
      schedule: events.Schedule.rate(cdk.Duration.minutes(15)),
      description: 'Trigger routine reminders every 15 minutes',
    });
    reminderRule.addTarget(new targets.LambdaFunction(reminderFunction));

    // Outputs
    new cdk.CfnOutput(this, 'APIEndpoint', {
      value: api.url,
      description: 'API Gateway endpoint',
    });

    new cdk.CfnOutput(this, 'AssetsBucketName', {
      value: assetsBucket.bucketName,
      description: 'S3 bucket for user assets',
    });
  }
}