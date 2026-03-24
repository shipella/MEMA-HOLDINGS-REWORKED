"use client"

import { useState, useRef, useEffect } from "react"
import { 
  Bot, 
  Send, 
  Sparkles, 
  Lightbulb, 
  Target, 
  FileText, 
  Mail, 
  Calendar,
  RefreshCw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  User,
  Plus,
  X,
  Zap
} from "lucide-react"
import { toast } from "sonner"

type Message = {
  id: number
  role: "user" | "assistant"
  content: string
  timestamp: Date
  suggestions?: string[]
}

type QuickAction = {
  id: number
  title: string
  description: string
  icon: React.ElementType
  prompt: string
}

const quickActions: QuickAction[] = [
  {
    id: 1,
    title: "Generate Follow-up Email",
    description: "Create professional follow-up email for leads",
    icon: Mail,
    prompt: "Write a professional follow-up email for a lead who showed interest in FWA 5G package but hasn't converted yet"
  },
  {
    id: 2,
    title: "Qualify Lead",
    description: "Score and qualify potential customers",
    icon: Target,
    prompt: "Help me qualify this lead: Business with 100 employees, needs reliable internet for cloud apps, budget around 500k TSh monthly"
  },
  {
    id: 3,
    title: "Create Outreach Strategy",
    description: "Develop personalized outreach plan",
    icon: Lightbulb,
    prompt: "Create an outreach strategy for converting a warm lead interested in Dedicated Internet for their corporate office"
  },
  {
    id: 4,
    title: "Generate Quote",
    description: "Draft quotation for client",
    icon: FileText,
    prompt: "Help me create a quotation for a SME customer needing M2M combo package with 50GB data and unlimited voice"
  },
  {
    id: 5,
    title: "Set Reminder",
    description: "Create task or follow-up reminder",
    icon: Calendar,
    prompt: "Create a reminder to follow up with John Smith about his FWA installation scheduled for next week"
  },
  {
    id: 6,
    title: "Summarize Call",
    description: "Generate call summary notes",
    icon: Bot,
    prompt: "Generate a professional call summary from these notes: Client called about upgrading from 4G to 5G router, interested in fiber option, wants site survey"
  },
]

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content: "Hello! I'm your AI Sales Assistant at MEMA Holdings. I can help you with:\n\n• **Qualifying leads** - Score and assess potential customers\n• **Generating emails** - Create professional follow-ups and outreach\n• **Outreach strategies** - Develop personalized plans\n• **Setting reminders** - Never miss a follow-up\n• **Summarizing calls** - Quick notes from client conversations\n\nHow can I help you today?",
      timestamp: new Date(),
      suggestions: ["Help qualify a new lead", "Write a follow-up email", "Create outreach strategy"]
    }
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async (prompt?: string) => {
    const userInput = prompt || input
    if (!userInput.trim()) return

    const userMessage: Message = {
      id: messages.length + 1,
      role: "user",
      content: userInput,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setShowQuickActions(false)

    setTimeout(() => {
      const aiResponse: Message = {
        id: messages.length + 2,
        role: "assistant",
        content: generateAIResponse(userInput),
        timestamp: new Date(),
        suggestions: ["Help me with another task", "Show quick actions"]
      }
      setMessages(prev => [...prev, aiResponse])
      setIsLoading(false)
      toast.success("Response generated")
    }, 1500)
  }

  const generateAIResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase()
    
    if (lowerQuery.includes("email") || lowerQuery.includes("follow")) {
      return `Here's a professional follow-up email draft:

---

**Subject:** Follow-up: Your FWA 5G Solution from MEMA Holdings

Dear [Client Name],

Thank you for taking the time to speak with us today about your internet connectivity needs.

As discussed, our FWA 5G solution offers:
• Up to 500 Mbps speeds
• Unlimited data
• Free installation
• 24/7 support

I'd love to schedule a no-obligation site survey at your convenience to provide a customized quote.

Best regards,
[Your Name]
MEMA Holdings
+255 655 210 316

---

Would you like me to customize this for a specific lead?`
    }

    if (lowerQuery.includes("qualify") || lowerQuery.includes("lead")) {
      return `Based on the lead information provided, here's my qualification assessment:

**Lead Score: 85/100** ✅

**Qualification Breakdown:**
✅ **Budget Fit** - 500k TSh matches our SME packages
✅ **Business Need** - 100 employees need reliable internet
✅ **Decision Maker** - Assumed (can confirm)
⚠️ **Timeline** - Need to establish urgency
⚠️ **Technical Fit** - Recommend site survey

**Recommended Next Steps:**
1. Schedule site survey this week
2. Prepare custom quote for FWA 5G or Dedicated
3. Include ROI analysis for 100-user scenario

Would you like me to create a follow-up task?`
    }

    if (lowerQuery.includes("strategy") || lowerQuery.includes("outreach")) {
      return `Here's a personalized outreach strategy for this lead:

**Phase 1: Build Trust (Week 1-2)**
• Send educational content about FWA vs Fiber
• Share case studies from similar businesses
• Offer free bandwidth assessment

**Phase 2: Demonstrate Value (Week 2-3)**
• Propose site survey at no cost
• Provide speed test from their location
• Create custom ROI calculation

**Phase 3: Close (Week 3-4)**
• Present tailored quote with multiple options
• Offer limited-time installation discount
• Include 1-month free support

**Key Pain Points to Address:**
• 100 employees need reliability for video calls
• Cloud applications require consistent speeds
• Current solution may be limiting productivity

Shall I generate email templates for this outreach?`
    }

    return `I understand you're asking about: "${query}"

Here are some things I can help you with:

• **Lead Qualification** - Assess and score potential customers
• **Email Generation** - Create professional follow-ups, proposals
• **Call Summaries** - Quick notes from client conversations  
• **Task Creation** - Set reminders and follow-up tasks
• **Sales Strategy** - Develop personalized outreach plans

Could you provide more details about what you need? Or choose from the quick actions below.`
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard!")
  }

  return (
    <div className="h-[calc(100vh-8rem)] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex">
      {/* Quick Actions Sidebar */}
      <div className="hidden lg:block w-72 border-r border-slate-200 bg-slate-50">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">Quick Actions</p>
              <p className="text-xs text-slate-500">One-click AI prompts</p>
            </div>
          </div>
        </div>
        <div className="p-3 space-y-2 overflow-y-auto h-full pb-20">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => handleSend(action.prompt)}
              className="w-full text-left p-3 bg-white rounded-lg border border-slate-200 hover:border-purple-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                  <action.icon className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">{action.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{action.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">AI Sales Assistant</p>
              <p className="text-xs text-purple-600">Powered by AI • Always ready to help</p>
            </div>
          </div>
          <button
            onClick={() => {
              setMessages([{
                id: 1,
                role: "assistant",
                content: "Hello! I'm your AI Sales Assistant at MEMA Holdings. I can help you with lead qualification, email generation, outreach strategies, and more. How can I assist you today?",
                timestamp: new Date(),
                suggestions: ["Help qualify a new lead", "Write a follow-up email", "Create outreach strategy"]
              }])
              setShowQuickActions(true)
              toast.success("Chat reset")
            }}
            className="p-2 hover:bg-slate-100 rounded-lg"
          >
            <RefreshCw className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-slate-50 to-white">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'assistant' 
                    ? 'bg-gradient-to-br from-purple-500 to-purple-600' 
                    : 'bg-gradient-to-br from-green-500 to-green-600'
                }`}>
                  {msg.role === 'assistant' ? (
                    <Bot className="h-4 w-4 text-white" />
                  ) : (
                    <User className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}>
                    <p className="text-sm whitespace-pre-line">{msg.content}</p>
                  </div>
                  
                  {msg.role === 'assistant' && (
                    <div className={`flex items-center gap-2 mt-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <button 
                        onClick={() => copyToClipboard(msg.content)}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600">
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600">
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {msg.suggestions.map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => handleSend(suggestion)}
                          className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-xs font-medium hover:bg-purple-100 transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}

                  <span className="text-xs text-slate-400 mt-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="flex gap-3">
                <div className="h-8 w-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="h-2 w-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="h-2 w-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <div className="flex items-center gap-2 mb-2">
            <button 
              onClick={() => setShowQuickActions(!showQuickActions)}
              className="flex items-center gap-1 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-xs font-medium hover:bg-purple-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Quick Actions
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showQuickActions ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showQuickActions && (
            <div className="flex flex-wrap gap-2 mb-3">
              {quickActions.slice(0, 4).map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleSend(action.prompt)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium hover:bg-slate-200 transition-colors"
                >
                  <Plus className="h-3 w-3" />
                  {action.title}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); handleSend() }} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything about sales, leads, or products..."
              className="flex-1 px-4 py-3 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-full hover:opacity-90 disabled:opacity-50 transition-all"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
