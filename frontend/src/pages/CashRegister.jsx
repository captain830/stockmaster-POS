import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Wallet, Lock, Unlock, Clock } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { cashRegisterApi } from '../services/saleApi.js';
import { money, dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

export default function CashRegister() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const [openingCash, setOpeningCash] = useState('');
  const [closeOpen, setCloseOpen] = useState(false);
  const [actualCash, setActualCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  // 1. Get the current user's active session
  const { data: openData } = useQuery({
    queryKey: ['cash-open'],
    queryFn: cashRegisterApi.getOpen,
    refetchInterval: 30000,
  });

  // 2. Get ALL active sessions (for the Owner's dashboard view)
  const { data: activeSessionsData } = useQuery({
    queryKey: ['cash-active-sessions'],
    queryFn: () => cashRegisterApi.sessions({ status: 'OPEN', limit: 10 }),
    refetchInterval: 15000, // Refresh every 15 seconds
  });

  // 3. Get historical sessions (all users)
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['cash-sessions'],
    queryFn: () => cashRegisterApi.sessions({ limit: 20 }),
  });

  const openMut = useMutation({
    mutationFn: (cash) => cashRegisterApi.open(cash),
    onSuccess: () => {
      toast.success('Register opened successfully');
      setOpeningCash('');
      qc.invalidateQueries({ queryKey: ['cash-open'] });
      qc.invalidateQueries({ queryKey: ['cash-active-sessions'] });
      qc.invalidateQueries({ queryKey: ['cash-sessions'] });
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed to open register'),
  });

  const closeMut = useMutation({
    mutationFn: ({ id, cash, notes }) => cashRegisterApi.close(id, cash, notes),
    onSuccess: (res) => {
      const v = Number(res.session.variance);
      if (v === 0) toast.success('Register closed — perfect match!');
      else if (v > 0) toast.success(`Register closed — over by ${money(v, currency)}`);
      else toast.warning(`Register closed — short by ${money(Math.abs(v), currency)}`);
      
      setCloseOpen(false);
      setActualCash('');
      setCloseNotes('');
      qc.invalidateQueries({ queryKey: ['cash-open'] });
      qc.invalidateQueries({ queryKey: ['cash-active-sessions'] });
      qc.invalidateQueries({ queryKey: ['cash-sessions'] });
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed to close register'),
  });

  const session = openData?.session;
  const activeShifts = activeSessionsData?.items || [];

  const columns = [
    {
      key: 'openedAt',
      header: 'Opened',
      render: (s) => dateTime(s.openedAt),
    },
    { 
      key: 'cashier', 
      header: 'Cashier', 
      render: (s) => (
        <div>
          <p className="font-medium">{s.user?.fullName}</p>
          <p className="text-xs text-muted-foreground">{s.branch?.name}</p>
        </div>
      ) 
    },
    { key: 'opening', header: 'Opening', render: (s) => money(s.openingCash, currency) },
    { key: 'expected', header: 'Expected', render: (s) => money(s.expectedCash, currency) },
    { key: 'actual', header: 'Actual', render: (s) => money(s.actualCash, currency) },
    {
      key: 'variance',
      header: 'Variance',
      render: (s) => {
        const v = Number(s.variance);
        return (
          <span className={`font-medium ${v === 0 ? 'text-green-600' : v > 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {money(v, currency)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <Badge variant={s.status === 'OPEN' ? 'success' : 'default'}>{s.status}</Badge>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <PageHeader
        title="Cash Register"
        subtitle="Manage shifts and reconcile cash drawers"
      />

      {/* --- OWNER VIEW: Active Shifts Right Now --- */}
      {activeShifts.length > 0 && (
        <Card className="border-primary/20 shadow-sm bg-primary/5">
          <CardBody>
            <div className="flex items-center gap-2 mb-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <h3 className="font-bold text-sm uppercase tracking-wide text-primary">
                Active Shifts Right Now
              </h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeShifts.map((shift) => (
                <div key={shift.id} className="p-3 bg-background border rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-primary font-bold text-xs">
                        {shift.user?.fullName?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-sm leading-none">{shift.user?.fullName}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{shift.branch?.name}</p>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Opened</span>
                      <span className="font-medium">{new Date(shift.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Float</span>
                      <span className="font-medium text-green-600">{money(shift.openingCash, currency)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {/* --- YOUR SHIFT VIEW (For the logged-in user) --- */}
      {session ? (
        <Card>
          <CardBody>
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-green-100 text-green-700 p-2">
                  <Unlock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">Your register is open</h3>
                  <p className="text-sm text-muted-foreground">
                    Opened {dateTime(session.openedAt)} with {money(session.openingCash, currency)} float.
                  </p>
                </div>
              </div>
              <Button variant="danger" onClick={() => setCloseOpen(true)}>
                <Lock className="h-4 w-4 mr-2" /> Close My Register
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <div className="flex items-start gap-3 mb-4">
              <div className="rounded-lg bg-muted p-2">
                <Lock className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold">Open your register</h3>
                <p className="text-sm text-muted-foreground">
                  Count your starting cash to begin your shift. You cannot sell until this is done.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end max-w-md">
              <div className="flex-1">
                <Label>Opening Float ({currency})</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <Button
                onClick={() => openMut.mutate(Number(openingCash))}
                disabled={!openingCash || openMut.isPending}
                className="w-full sm:w-auto"
              >
                {openMut.isPending ? 'Opening…' : 'Open Register'}
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* --- SESSION HISTORY --- */}
      <Card>
        <CardBody>
          <h3 className="font-semibold mb-3">Shift History</h3>
          {!sessionsLoading && sessionsData?.items?.length === 0 ? (
            <EmptyState icon={Wallet} title="No sessions yet" description="Open a register to start your shift" />
          ) : (
            <DataTable columns={columns} data={sessionsData?.items || []} loading={sessionsLoading} />
          )}
        </CardBody>
      </Card>

      {/* --- CLOSE REGISTER MODAL --- */}
      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Close Register">
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Opening Float</span>
              <span className="font-medium">{money(session?.openingCash || 0, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cash Sales Today</span>
              <span className="font-medium">{money(Number(session?.expectedCash) - Number(session?.openingCash), currency)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 font-bold">
              <span>Expected in Drawer</span>
              <span>{money(session?.expectedCash || 0, currency)}</span>
            </div>
          </div>
          
          <div>
            <Label>Actual Cash Counted</Label>
            <Input
              type="number"
              step="0.01"
              autoFocus
              value={actualCash}
              onChange={(e) => setActualCash(e.target.value)}
              placeholder="Enter cash you physically counted"
            />
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Input value={closeNotes} onChange={(e) => setCloseNotes(e.target.value)} placeholder="Any observations?" />
          </div>

          {actualCash && (
            <div className={`p-3 rounded-lg border font-bold flex justify-between ${
              Number(actualCash) - Number(session?.expectedCash || 0) === 0 ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              <span>Variance:</span>
              <span>{money(Number(actualCash) - Number(session?.expectedCash || 0), currency)}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCloseOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={!actualCash || closeMut.isPending}
              onClick={() => closeMut.mutate({ id: session.id, cash: Number(actualCash), notes: closeNotes })}
            >
              {closeMut.isPending ? 'Closing…' : 'Close & Reconcile'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}