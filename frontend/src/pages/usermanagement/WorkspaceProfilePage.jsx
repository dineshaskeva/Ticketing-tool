import { useState } from 'react'
import { Avatar, Badge, Button, Form, Input } from '@/components/elements'
import { getRoleLabel } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { updateCurrentUser } from '@/redux/slices/authSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { updateUser } from '@/redux/slices/usersSlice'

export default function WorkspaceProfilePage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)

  const [name, setName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')

  if (!currentUser) return null

  const handleSave = (e) => {
    e.preventDefault()
    dispatch(updateUser(currentUser.id, { name: name.trim(), phone: phone.trim() }))
    dispatch(updateCurrentUser({ name: name.trim(), phone: phone.trim() }))
    dispatch(addToast({ title: 'Profile updated', message: 'Your profile changes have been saved.', type: 'success' }))
  }

  return (
    <div className="stack-xl max-w-168">
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="text-body text-muted mt-0-5">Manage your ASKEVA account details</p>
      </div>

      <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
        <div className="row gap-4 border-bottom-light pb-4">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="text-xl bold text-strong-2">{currentUser.name}</div>
            <div className="text-small text-muted">{currentUser.email}</div>
            <div className="row mt-1-5 gap-2">
              <Badge tone="emerald">{getRoleLabel(currentUser)}</Badge>
              {currentUser.team && <Badge tone="slate">{currentUser.team}</Badge>}
            </div>
          </div>
        </div>

        <Form onSubmit={handleSave} className="stack-md">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </Form>
      </div>
    </div>
  )
}
