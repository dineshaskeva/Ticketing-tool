import { ShieldCheck } from 'lucide-react'
import { Badge, Toggle } from '@/components/ui'
import { COMPANY_TOGGLEABLE_PERMISSIONS } from '@/utils/domain/permissions'
import { usePermissionStore } from '@/store/permissionStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export default function AccessControlPage() {
  const companies = useUserStore((s) => s.companies)
  const companyPermissions = usePermissionStore((s) => s.companyPermissions)
  const toggleCompanyPermission = usePermissionStore((s) => s.toggleCompanyPermission)
  const addToast = useToastStore((s) => s.addToast)

  const handleToggle = (company, perm) => {
    const current = companyPermissions[company.id]?.[perm.key] !== false
    toggleCompanyPermission(company.id, perm.key)
    addToast({
      title: `${perm.label} ${current ? 'disabled' : 'enabled'}`,
      message: `Updated live for ${company.name}.`,
      type: 'info',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Tenant Access Control</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Toggle feature capabilities per company. Changes propagate to the Admin UI immediately.
          </p>
        </div>
        <Badge tone="indigo">
          <ShieldCheck className="w-3.5 h-3.5" /> Live Policy Matrix
        </Badge>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head border-b border-brand-700/20 text-xs font-semibold text-white">
                <th className="px-6 py-4 min-w-[220px]">Capability / Permission</th>
                {companies.map((c) => (
                  <th key={c.id} className="px-6 py-4 text-center min-w-[160px]">
                    <div className="text-slate-900 font-semibold">{c.name}</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">
                      {c.plan} Plan
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPANY_TOGGLEABLE_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-slate-900">{perm.label}</div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">{perm.key}</div>
                  </td>
                  {companies.map((comp) => {
                    const enabled = companyPermissions[comp.id]?.[perm.key] !== false
                    return (
                      <td key={comp.id} className="px-6 py-4 text-center">
                        <div className="inline-flex justify-center">
                          <Toggle
                            checked={enabled}
                            onChange={() => handleToggle(comp, perm)}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
