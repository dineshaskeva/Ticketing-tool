import { useState } from 'react'
import { Avatar, Badge, Button, Input } from '@/components/ui'
import { getRoleLabel } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export default function WorkspaceProfilePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser)
  const updateUser = useUserStore((s) => s.updateUser)
  const addToast = useToastStore((s) => s.addToast)

  const [name, setName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')

  if (!currentUser) return null

  const handleSave = (e) => {
    e.preventDefault()
    updateUser(currentUser.id, { name: name.trim(), phone: phone.trim() })
    updateCurrentUser({ name: name.trim(), phone: phone.trim() })
    addToast({ title: 'Profile updated', message: 'Your profile changes have been saved.', type: 'success' })
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your ASKEVA account details</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="text-lg font-bold text-slate-900">{currentUser.name}</div>
            <div className="text-xs text-slate-500">{currentUser.email}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge tone="emerald">{getRoleLabel(currentUser)}</Badge>
              {currentUser.team && <Badge tone="slate">{currentUser.team}</Badge>}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </form>
      </div>
    </div>
  )
}
