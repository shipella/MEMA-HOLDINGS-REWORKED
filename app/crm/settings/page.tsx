"use client"

import { useState } from "react"
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Bell, 
  Moon, 
  Sun, 
  Upload, 
  Save, 
  Camera,
  Shield,
  Globe
} from "lucide-react"
import { toast } from "sonner"

export default function SettingsPage() {
  const [darkMode, setDarkMode] = useState(false)
  const [profile, setProfile] = useState({
    name: "CRM Admin",
    email: "admin@mema.co.tz",
    phone: "+255 655 210 316",
    role: "Admin"
  })

  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    leads: true,
    payments: true,
    reports: true
  })

  const handleSave = () => {
    toast.success("Settings saved successfully!")
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Settings</h1>

      {/* Profile Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <User className="h-5 w-5 text-green-600" />
          Profile Settings
        </h2>
        
        <div className="flex items-start gap-6 mb-6">
          <div className="relative">
            <div className="h-24 w-24 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
              {profile.name.charAt(0)}
            </div>
            <button className="absolute bottom-0 right-0 h-8 w-8 bg-white border-2 border-slate-200 rounded-full flex items-center justify-center shadow-sm hover:bg-slate-50">
              <Camera className="h-4 w-4 text-slate-600" />
            </button>
          </div>
          <div className="flex-1">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <input
                  type="text"
                  value={profile.role}
                  disabled
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <Mail className="h-4 w-4 inline mr-1" />
              Email Address
            </label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <Phone className="h-4 w-4 inline mr-1" />
              Phone Number
            </label>
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
      </div>

      {/* Appearance Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          {darkMode ? <Moon className="h-5 w-5 text-purple-500" /> : <Sun className="h-5 w-5 text-yellow-500" />}
          Appearance
        </h2>
        
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
          <div>
            <p className="font-medium text-slate-800">Dark Mode</p>
            <p className="text-sm text-slate-500">Switch between light and dark theme</p>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`relative h-10 w-16 rounded-full transition-colors ${
              darkMode ? 'bg-purple-600' : 'bg-slate-300'
            }`}
          >
            <div className={`absolute top-1 h-8 w-8 bg-white rounded-full shadow-md transition-transform flex items-center justify-center ${
              darkMode ? 'translate-x-7' : 'translate-x-1'
            }`}>
              {darkMode ? (
                <Moon className="h-4 w-4 text-purple-600" />
              ) : (
                <Sun className="h-4 w-4 text-yellow-500" />
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Bell className="h-5 w-5 text-red-500" />
          Notifications
        </h2>
        
        <div className="space-y-4">
          {[
            { key: 'email', label: 'Email Notifications', desc: 'Receive notifications via email' },
            { key: 'push', label: 'Push Notifications', desc: 'Browser push notifications' },
            { key: 'leads', label: 'New Lead Alerts', desc: 'Get notified when new leads are added' },
            { key: 'payments', label: 'Payment Alerts', desc: 'Updates on credit and payments' },
            { key: 'reports', label: 'Weekly Reports', desc: 'Receive weekly performance reports' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <p className="font-medium text-slate-800">{item.label}</p>
                <p className="text-sm text-slate-500">{item.desc}</p>
              </div>
              <button
                onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key as keyof typeof notifications] })}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  notifications[item.key as keyof typeof notifications] ? 'bg-green-500' : 'bg-slate-300'
                }`}
              >
                <div className={`absolute top-0.5 h-5 w-5 bg-white rounded-full shadow transition-transform ${
                  notifications[item.key as keyof typeof notifications] ? 'translate-x-5' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Security Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-500" />
          Security
        </h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-slate-600" />
              <div>
                <p className="font-medium text-slate-800">Change Password</p>
                <p className="text-sm text-slate-500">Update your account password</p>
              </div>
            </div>
            <button className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
              Update
            </button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-slate-600" />
              <div>
                <p className="font-medium text-slate-800">Two-Factor Authentication</p>
                <p className="text-sm text-slate-500">Add an extra layer of security</p>
              </div>
            </div>
            <button className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600">
              Enable
            </button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium hover:opacity-90 shadow-md"
        >
          <Save className="h-5 w-5" />
          Save Changes
        </button>
      </div>
    </div>
  )
}
