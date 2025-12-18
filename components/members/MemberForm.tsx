
import React, { useState, useEffect, useRef } from 'react';
import { Member, Policy, Dependant, User, Claim, AuditLog, MedicalCondition, Allergy, Medication, Benefit, Agent, PremiumPayer } from '../../types';
import { MOCK_CLAIMS } from '../../services/mockData';
import { memberService } from '../../services/memberService';
import { policyService } from '../../services/policyService';
import { agentService } from '../../services/agentService';
import { payerService } from '../../services/payerService';
import { 
  User as UserIcon, 
  CreditCard, 
  Users, 
  ShieldCheck, 
  FileText, 
  Plus, 
  Trash2,
  Save,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Loader2,
  Filter,
  ArrowUp,
  ArrowDown,
  Camera,
  Upload,
  Download,
  Ban,
  Edit,
  Power,
  Lock,
  History,
  X,
  Activity,
  Search,
  Briefcase
} from 'lucide-react';

interface MemberFormProps {
  initialMember?: Member;
  onSave: (member: Member) => Promise<void> | void;
  onCancel: () => void;
  currentUser: User;
}

const emptyMember: Member = {
  id: '',
  firstName: '',
  lastName: '',
  email: '',
  idNumber: '',
  dob: '',
  maritalStatus: 'Single',
  address: '',
  phoneNumber: '',
  gender: 'Male',
  bankingDetails: { bankName: '', branchCode: '', accountNumber: '' },
  premiumPayer: '',
  policyId: '',
  joinDate: new Date().toISOString().split('T')[0],
  policyEndDate: '',
  agentIds: [],
  dependants: [],
  medicalHistory: { conditions: [], allergies: [], medications: [] },
  status: 'Pending',
  balance: 0,
  photoUrl: '',
  applicationFormUrl: ''
};

const MemberForm: React.FC<MemberFormProps> = ({ initialMember, onSave, onCancel, currentUser }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState<Member>(initialMember || emptyMember);
  
  // Data States
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [payers, setPayers] = useState<PremiumPayer[]>([]);

  // Dependant Form State
  const [dependantForm, setDependantForm] = useState<Partial<Dependant>>({});
  const [isAddingDependant, setIsAddingDependant] = useState(false);
  const [editingDependantId, setEditingDependantId] = useState<string | null>(null);
  const dependantFormRef = useRef<HTMLDivElement>(null); // Ref for scrolling

  // Suspension Modal State
  const [suspensionModal, setSuspensionModal] = useState<{ isOpen: boolean; dependantId: string | null }>({ isOpen: false, dependantId: null });
  const [suspensionData, setSuspensionData] = useState({ reason: '', date: new Date().toISOString().split('T')[0] });

  // Medical History Form State
  const [conditionForm, setConditionForm] = useState<Partial<MedicalCondition>>({ severity: 'Mild' });
  const [allergyForm, setAllergyForm] = useState<Partial<Allergy>>({ severity: 'Mild' });
  const [medicationForm, setMedicationForm] = useState<Partial<Medication>>({});

  // Agent Multi-Select State
  const [agentSearch, setAgentSearch] = useState('');
  const [isAgentDropdownOpen, setIsAgentDropdownOpen] = useState(false);

  // Tab Filtering State - Default to 'principal' instead of 'all'
  const [selectedMemberId, setSelectedMemberId] = useState<string>('principal');

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Refs for file inputs
  const profileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
      const fetchData = async () => {
          const [pols, bens, agts, payersList] = await Promise.all([
              policyService.getPolicies(),
              policyService.getBenefits(),
              agentService.getAll(),
              payerService.getAll()
          ]);
          setPolicies(pols);
          setBenefits(bens);
          setAgents(agts);
          setPayers(payersList);
      };
      fetchData();
  }, []);

  const tabs = [
    { label: 'Personal Information', icon: UserIcon },
    { label: 'Product & Agent', icon: ShieldCheck },
    { label: 'Dependants', icon: Users },
    { label: 'Medical History', icon: Activity },
    { label: 'Benefits', icon: CreditCard },
    { label: 'Claims', icon: FileText },
  ];

  // Construct Family List for Filters
  const familyMembers = [
      { 
          id: formData.id || 'principal', 
          name: `${formData.firstName} ${formData.lastName}`.trim() || 'Principal Member', 
          type: 'Principal' 
      },
      ...formData.dependants.map(d => ({ 
          id: d.id, 
          name: `${d.firstName} ${d.lastName}`, 
          type: d.relationship 
      }))
  ];

  // Agent Filter Logic
  const availableAgents = agents.filter(a => !formData.agentIds.includes(a.id));
  const filteredAgents = availableAgents.filter(a => a.name.toLowerCase().includes(agentSearch.toLowerCase()));

  const addAgent = (agentId: string) => {
      setFormData(prev => ({
          ...prev,
          agentIds: [...prev.agentIds, agentId]
      }));
      setIsAgentDropdownOpen(false);
      setAgentSearch('');
  };

  const removeAgent = (agentId: string) => {
      setFormData(prev => ({
          ...prev,
          agentIds: prev.agentIds.filter(id => id !== agentId)
      }));
  };

  // Ensure selection is valid if dependants change
  useEffect(() => {
      const exists = familyMembers.find(m => m.id === selectedMemberId);
      if (!exists) {
          setSelectedMemberId(familyMembers[0].id);
      }
  }, [formData.dependants, selectedMemberId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'document' | 'dependant') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const memberId = formData.id || `temp-${Date.now()}`;
      const ext = file.name.split('.').pop();
      let path = '';
      
      if (type === 'profile') {
        path = `${memberId}/profile-${Date.now()}.${ext}`;
      } else if (type === 'document') {
        path = `${memberId}/application-form-${Date.now()}.${ext}`;
      } else if (type === 'dependant') {
        path = `${memberId}/dependants/${Date.now()}.${ext}`;
      }

      const url = await memberService.uploadFile(file, path);
      
      if (url) {
        if (type === 'profile') {
          setFormData(prev => ({ ...prev, photoUrl: url }));
        } else if (type === 'document') {
           setFormData(prev => ({ ...prev, applicationFormUrl: url }));
        } else if (type === 'dependant') {
           setDependantForm(prev => ({ ...prev, photoUrl: url }));
        }
      }
    } catch (err) {
      console.error('File upload failed', err);
      alert('File upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const calculateChanges = (oldM: Member, newM: Member) => {
    const changes: Record<string, { old: any, new: any }> = {};
    const fieldsToTrack: (keyof Member)[] = ['firstName', 'lastName', 'status', 'policyId', 'email', 'phoneNumber', 'address', 'dob', 'policyEndDate'];
    
    fieldsToTrack.forEach(field => {
        if (oldM[field] !== newM[field]) {
            changes[field] = { old: oldM[field], new: newM[field] };
        }
    });
    return changes;
  };

  const handleSaveWrapper = async (updatedData: Member) => {
      // VALIDATION: Ensure Premium Payer is selected if not Self-Paying
      if (updatedData.premiumPayer !== 'Self' && !updatedData.premiumPayerId) {
          alert("Validation Error: Please select a Premium Payer or mark the member as an Individual Self-Payer in the Product & Agent tab.");
          // Switch to the relevant tab to help user
          setActiveTab(1); 
          return;
      }

      setIsSaving(true);
      const isNew = !initialMember || !initialMember.id;
      const finalId = updatedData.id || `MEM-TEMP-${Date.now()}`;
      const payload = { ...updatedData, id: finalId };
      
      try {
        await onSave(payload);

        let auditAction: 'Create' | 'Update' = isNew ? 'Create' : 'Update';
        let changes: Record<string, any> = {};

        if (isNew) {
            changes = { "all": { old: null, new: "Record Created" } };
        } else if (initialMember) {
            changes = calculateChanges(initialMember, payload);
        }

        if (isNew || Object.keys(changes).length > 0) {
            await memberService.saveAuditLog({
                recordId: finalId,
                entity: 'Member',
                action: auditAction,
                changes: changes,
                performedBy: currentUser.name,
                timestamp: new Date().toISOString()
            });
        }
      } catch (e) {
        console.error("Save failed", e);
      } finally {
        setIsSaving(false);
      }
  };

  // --- Sub-Components ---
  
  const handleSaveDependant = () => {
    if (!dependantForm.firstName || !dependantForm.lastName) return;
    
    if (editingDependantId) {
      setFormData(prev => ({
        ...prev,
        dependants: prev.dependants.map(d => d.id === editingDependantId ? { ...d, ...dependantForm } as Dependant : d)
      }));
    } else {
      const newDependant: Dependant = {
        id: `DEP-${Date.now()}`,
        firstName: dependantForm.firstName || '',
        middleName: dependantForm.middleName,
        lastName: dependantForm.lastName || '',
        dob: dependantForm.dob || '',
        idNumber: dependantForm.idNumber || '',
        relationship: dependantForm.relationship || 'Child',
        joinDate: dependantForm.joinDate || new Date().toISOString().split('T')[0],
        gender: (dependantForm.gender as any) || 'Male',
        photoUrl: dependantForm.photoUrl,
        status: 'Active'
      };
      setFormData(prev => ({ ...prev, dependants: [...prev.dependants, newDependant] }));
    }
    setDependantForm({});
    setIsAddingDependant(false);
    setEditingDependantId(null);
  };

  const handleEditDependant = (dep: Dependant) => {
      setDependantForm(dep); 
      setEditingDependantId(dep.id); 
      setIsAddingDependant(true);
      // Scroll to the form to ensure visibility
      setTimeout(() => {
          dependantFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
  };

  const handleToggleClick = (dependant: Dependant) => {
      if (dependant.status === 'Active' || !dependant.status) {
          // Open Suspension Modal
          setSuspensionModal({ isOpen: true, dependantId: dependant.id });
          setSuspensionData({ reason: '', date: new Date().toISOString().split('T')[0] });
      } else {
          // Activate Dependant
          // Ensure Principal is Active first
          if (formData.status !== 'Active') {
              alert(`Cannot activate dependant while Principal Member is ${formData.status}. Please activate the Principal Member first.`);
              return;
          }

          // Reactivate immediately
          setFormData(prev => ({
              ...prev,
              dependants: prev.dependants.map(d => {
                  if (d.id === dependant.id) {
                      return { ...d, status: 'Active', suspensionReason: undefined, suspensionDate: undefined };
                  }
                  return d;
              })
          }));
      }
  };

  const confirmSuspension = () => {
      if (!suspensionModal.dependantId) return;
      if (!suspensionData.reason) return alert("Please provide a reason for suspension.");

      setFormData(prev => ({
          ...prev,
          dependants: prev.dependants.map(d => {
              if (d.id === suspensionModal.dependantId) {
                  return {
                      ...d,
                      status: 'Suspended',
                      suspensionReason: suspensionData.reason,
                      suspensionDate: suspensionData.date
                  };
              }
              return d;
          })
      }));
      setSuspensionModal({ isOpen: false, dependantId: null });
  };

  const addMedicalCondition = () => {
    if (!conditionForm.name || !conditionForm.diagnosedDate) return;
    const newItem: MedicalCondition = {
      id: `COND-${Date.now()}`,
      name: conditionForm.name,
      diagnosedDate: conditionForm.diagnosedDate,
      severity: (conditionForm.severity as any) || 'Mild'
    };
    setFormData(prev => ({ ...prev, medicalHistory: { ...prev.medicalHistory!, conditions: [...(prev.medicalHistory?.conditions || []), newItem] } }));
    setConditionForm({ severity: 'Mild', name: '', diagnosedDate: '' });
  };

  const addAllergy = () => {
    if (!allergyForm.allergen || !allergyForm.reaction) return;
    const newItem: Allergy = {
      id: `ALG-${Date.now()}`,
      allergen: allergyForm.allergen,
      reaction: allergyForm.reaction,
      severity: (allergyForm.severity as any) || 'Mild'
    };
    setFormData(prev => ({ ...prev, medicalHistory: { ...prev.medicalHistory!, allergies: [...(prev.medicalHistory?.allergies || []), newItem] } }));
    setAllergyForm({ severity: 'Mild', allergen: '', reaction: '' });
  };

  const addMedication = () => {
    if (!medicationForm.name || !medicationForm.dosage) return;
    const newItem: Medication = {
      id: `MED-${Date.now()}`,
      name: medicationForm.name,
      dosage: medicationForm.dosage,
      frequency: medicationForm.frequency || ''
    };
    setFormData(prev => ({ ...prev, medicalHistory: { ...prev.medicalHistory!, medications: [...(prev.medicalHistory?.medications || []), newItem] } }));
    setMedicationForm({ name: '', dosage: '', frequency: '' });
  };

  const renderPersonalTab = () => (
    <div className="space-y-6 animate-in fade-in">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 mb-8">
            <div className="relative group">
                <div className={`w-32 h-32 rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-100 flex items-center justify-center ${isUploading ? 'opacity-50' : ''}`}>
                    {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                    <UserIcon className="h-12 w-12 text-gray-300" />
                    )}
                </div>
                <button 
                    onClick={() => profileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 bg-teal-600 p-2 rounded-full text-white shadow-md hover:bg-teal-700 transition-colors"
                    type="button"
                >
                    <Camera className="h-4 w-4" />
                </button>
                <input 
                    type="file" 
                    ref={profileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'profile')}
                />
                {isUploading && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="h-8 w-8 text-teal-600 animate-spin"/></div>}
            </div>
            
            <div className="flex-1 space-y-2 text-center md:text-left">
                <h3 className="text-lg font-medium text-gray-900">Member Identity</h3>
                <p className="text-sm text-gray-500">Upload a clear passport-style photo for the member card.</p>
                {formData.id && <p className="text-xs text-gray-400 font-mono">ID: {formData.id}</p>}
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.firstName} onChange={e => setFormData({...formData, firstName: e.target.value})} />
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.lastName} onChange={e => setFormData({...formData, lastName: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input type="email" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">National ID / SSN</label>
                <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.idNumber} onChange={e => setFormData({...formData, idNumber: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                <input type="date" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marital Status</label>
                <select className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.maritalStatus} onChange={e => setFormData({...formData, maritalStatus: e.target.value})}>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                </select>
            </div>
            <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Residential Address</label>
                <textarea rows={3} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
            </div>
        </div>

        <div className="border-t border-gray-100 pt-6">
             <h4 className="text-sm font-bold text-gray-800 mb-4">Banking Details</h4>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
                    <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.bankingDetails.bankName} onChange={e => setFormData({...formData, bankingDetails: {...formData.bankingDetails, bankName: e.target.value}})} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Branch Code</label>
                    <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.bankingDetails.branchCode} onChange={e => setFormData({...formData, bankingDetails: {...formData.bankingDetails, branchCode: e.target.value}})} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                    <input type="text" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.bankingDetails.accountNumber} onChange={e => setFormData({...formData, bankingDetails: {...formData.bankingDetails, accountNumber: e.target.value}})} />
                </div>
             </div>
        </div>
    </div>
  );

  const renderProductTab = () => (
    <div className="space-y-6 animate-in fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Policy Plan</label>
                <select className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.policyId} onChange={e => setFormData({...formData, policyId: e.target.value})}>
                    <option value="">Select a Policy</option>
                    {policies.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.currency})</option>
                    ))}
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Membership Status</label>
                <select className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})}>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Terminated">Terminated</option>
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Join Date</label>
                <input type="date" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.joinDate} onChange={e => setFormData({...formData, joinDate: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Policy End Date</label>
                <input type="date" className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500" value={formData.policyEndDate || ''} onChange={e => setFormData({...formData, policyEndDate: e.target.value})} />
                <p className="text-xs text-gray-500 mt-1">Leave blank for open-ended policies.</p>
            </div>
            
            {/* UPDATED: Premium Payer Selection with Self Pay Toggle */}
            <div>
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700">Premium Payer</label>
                    <label className="flex items-center text-xs text-teal-600 cursor-pointer hover:text-teal-800 transition-colors">
                        <input 
                            type="checkbox" 
                            className="mr-1.5 rounded text-teal-600 focus:ring-teal-500 border-gray-300"
                            checked={formData.premiumPayer === 'Self'}
                            onChange={(e) => {
                                if (e.target.checked) {
                                    setFormData({ ...formData, premiumPayer: 'Self', premiumPayerId: undefined });
                                } else {
                                    setFormData({ ...formData, premiumPayer: '', premiumPayerId: undefined });
                                }
                            }}
                        />
                        Individual Self-Payer
                    </label>
                </div>
                <select 
                    className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-teal-500 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors" 
                    value={formData.premiumPayerId || ''} 
                    disabled={formData.premiumPayer === 'Self'}
                    onChange={e => {
                        const selectedPayer = payers.find(p => p.id === e.target.value);
                        setFormData({
                            ...formData, 
                            premiumPayerId: e.target.value,
                            premiumPayer: selectedPayer?.name || ''
                        });
                    }}
                >
                    <option value="">Select Payer...</option>
                    {payers.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                </select>
                {formData.premiumPayer !== 'Self' && !formData.premiumPayerId && (
                    <p className="text-xs text-amber-600 mt-1 flex items-center animate-pulse">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Required unless self-paying.
                    </p>
                )}
            </div>
            
            {/* AGENT SELECTION - MULTI SELECT */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Acquisition Agents / Brokers</label>
                <div className="relative">
                    <div className="border border-gray-300 rounded-lg p-2 bg-white min-h-[42px] focus-within:ring-2 focus-within:ring-teal-500 focus-within:border-teal-500 flex flex-wrap gap-2">
                        {formData.agentIds.map(agentId => {
                            const agent = agents.find(a => a.id === agentId);
                            return (
                                <span key={agentId} className="inline-flex items-center px-2 py-1 rounded bg-teal-50 text-teal-700 text-sm border border-teal-100">
                                    {agent?.name || 'Unknown'}
                                    <button 
                                        type="button"
                                        onClick={() => removeAgent(agentId)}
                                        className="ml-1 text-teal-500 hover:text-teal-900 focus:outline-none"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            );
                        })}
                        <input
                            type="text"
                            placeholder={formData.agentIds.length === 0 ? "Select Agent..." : ""}
                            className="flex-1 min-w-[100px] outline-none text-sm bg-transparent"
                            value={agentSearch}
                            onChange={(e) => {
                                setAgentSearch(e.target.value);
                                setIsAgentDropdownOpen(true);
                            }}
                            onFocus={() => setIsAgentDropdownOpen(true)}
                        />
                    </div>
                    
                    {/* Dropdown Menu */}
                    {isAgentDropdownOpen && (
                        <>
                            <div 
                                className="fixed inset-0 z-10" 
                                onClick={() => setIsAgentDropdownOpen(false)}
                            ></div>
                            <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                                {filteredAgents.length > 0 ? (
                                    filteredAgents.map(a => (
                                        <button
                                            key={a.id}
                                            type="button"
                                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex justify-between"
                                            onClick={() => addAgent(a.id)}
                                        >
                                            <span>{a.name}</span>
                                            <span className="text-xs text-gray-400">{a.type}</span>
                                        </button>
                                    ))
                                ) : (
                                    <div className="px-4 py-2 text-sm text-gray-500">No matching agents found</div>
                                )}
                            </div>
                        </>
                    )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                    {formData.agentIds.length > 1 
                        ? `Commission will be split between ${formData.agentIds.length} agents.` 
                        : "Select the primary agent for commission tracking."}
                </p>
            </div>
        </div>
        
        <div className="border-t border-gray-100 pt-6">
            <h4 className="text-sm font-bold text-gray-800 mb-4">Application Documents</h4>
             <div className="flex items-center p-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg">
                <FileText className="h-8 w-8 text-gray-400 mr-4" />
                <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{formData.applicationFormUrl ? 'Application Form Uploaded' : 'No Application Form'}</p>
                    <p className="text-xs text-gray-500">PDF or Image of signed application form.</p>
                </div>
                {formData.applicationFormUrl && (
                     <a href={formData.applicationFormUrl} target="_blank" rel="noopener noreferrer" className="p-2 text-blue-600 hover:text-blue-800">
                        <Download className="h-5 w-5" />
                     </a>
                )}
                <label className="cursor-pointer ml-2 p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium text-gray-700">
                    Upload
                    <input type="file" className="hidden" accept=".pdf,image/*" onChange={(e) => handleFileUpload(e, 'document')} />
                </label>
             </div>
        </div>
    </div>
  );

  const renderDependantsTab = () => (
    <div className="space-y-6 animate-in fade-in relative">
        <div className="flex justify-between items-center mb-4">
            <h4 className="text-lg font-bold text-gray-800">Registered Dependants</h4>
            {!isAddingDependant && (
                <button onClick={() => { setIsAddingDependant(true); setDependantForm({}); setEditingDependantId(null); }} className="flex items-center text-sm bg-teal-600 text-white px-3 py-2 rounded-lg hover:bg-teal-700">
                    <Plus className="h-4 w-4 mr-1" /> Add Dependant
                </button>
            )}
        </div>

        {isAddingDependant && (
            <div ref={dependantFormRef} className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6 animate-in slide-in-from-top-2">
                <h5 className="font-medium text-gray-900 mb-4">{editingDependantId ? 'Edit Dependant' : 'New Dependant'}</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <input placeholder="First Name" className="border rounded p-2" value={dependantForm.firstName || ''} onChange={e => setDependantForm({...dependantForm, firstName: e.target.value})} />
                    <input placeholder="Last Name" className="border rounded p-2" value={dependantForm.lastName || ''} onChange={e => setDependantForm({...dependantForm, lastName: e.target.value})} />
                    <input placeholder="ID Number" className="border rounded p-2" value={dependantForm.idNumber || ''} onChange={e => setDependantForm({...dependantForm, idNumber: e.target.value})} />
                    <input type="date" className="border rounded p-2" value={dependantForm.dob || ''} onChange={e => setDependantForm({...dependantForm, dob: e.target.value})} />
                    <select className="border rounded p-2" value={dependantForm.relationship || 'Child'} onChange={e => setDependantForm({...dependantForm, relationship: e.target.value})}>
                        <option value="Spouse">Spouse</option>
                        <option value="Child">Child</option>
                        <option value="Parent">Parent</option>
                    </select>
                    <select className="border rounded p-2" value={dependantForm.gender || 'Male'} onChange={e => setDependantForm({...dependantForm, gender: e.target.value as any})}>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                    </select>
                </div>
                <div className="flex justify-end gap-2">
                    <button onClick={() => setIsAddingDependant(false)} className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-100">Cancel</button>
                    <button onClick={handleSaveDependant} className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">Save Dependant</button>
                </div>
            </div>
        )}

        {formData.dependants.length === 0 ? (
            <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-lg border-2 border-dashed">
                No dependants registered.
            </div>
        ) : (
            <div className="space-y-3">
                {formData.dependants.map(dep => (
                    <div key={dep.id} className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm">
                        <div className="flex items-center">
                            <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center mr-3 font-bold text-gray-500">
                                {dep.firstName[0]}{dep.lastName[0]}
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">{dep.firstName} {dep.lastName}</p>
                                <p className="text-xs text-gray-500">
                                    {dep.relationship} • {dep.dob}
                                    {dep.status === 'Suspended' && dep.suspensionReason && (
                                        <span className="ml-2 text-red-500 italic"> - {dep.suspensionReason}</span>
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                             <span className={`text-xs px-2 py-1 rounded-full ${dep.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {dep.status || 'Active'}
                             </span>
                             <button 
                                onClick={() => handleToggleClick(dep)}
                                className={`p-1 ${dep.status === 'Active' || !dep.status ? 'text-red-400 hover:text-red-600' : 'text-green-400 hover:text-green-600'}`}
                                title={dep.status === 'Active' || !dep.status ? "Suspend Dependant" : "Activate Dependant"}
                                type="button"
                             >
                                {dep.status === 'Active' || !dep.status ? <Ban className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                             </button>
                             <button onClick={() => handleEditDependant(dep)} className="p-1 text-gray-400 hover:text-blue-600" type="button" title="Edit Dependant">
                                <Edit className="h-4 w-4" />
                             </button>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {/* Mini Form for Suspension */}
        {suspensionModal.isOpen && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-50/80 backdrop-blur-sm rounded-lg">
                <div className="bg-white p-6 rounded-xl shadow-lg border border-red-100 w-full max-w-sm animate-in zoom-in-95">
                    <div className="flex justify-between items-center mb-4">
                        <h5 className="font-bold text-red-700 flex items-center">
                            <Ban className="h-4 w-4 mr-2" /> Suspend Dependant
                        </h5>
                        <button onClick={() => setSuspensionModal({ isOpen: false, dependantId: null })} className="text-gray-400 hover:text-gray-600">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Reason for Suspension</label>
                            <select 
                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-red-500"
                                value={suspensionData.reason}
                                onChange={(e) => setSuspensionData({ ...suspensionData, reason: e.target.value })}
                            >
                                <option value="">Select Reason...</option>
                                <option value="Overage">Age Limit Reached (21+)</option>
                                <option value="Non-Payment">Non-Payment of Premium</option>
                                <option value="Fraud">Fraud Investigation</option>
                                <option value="Voluntary">Voluntary Cancellation</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Effective Date</label>
                            <input 
                                type="date" 
                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-red-500"
                                value={suspensionData.date}
                                onChange={(e) => setSuspensionData({ ...suspensionData, date: e.target.value })}
                            />
                        </div>
                        <div className="pt-2">
                            <button 
                                onClick={confirmSuspension}
                                className="w-full py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 shadow-sm"
                            >
                                Confirm Suspension
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );

  const renderMedicalHistoryTab = () => (
    <div className="space-y-8 animate-in fade-in">
        {/* Conditions */}
        <div>
            <h4 className="text-sm font-bold text-gray-800 mb-3 uppercase tracking-wider">Chronic Conditions</h4>
            <div className="flex gap-2 mb-4">
                <input placeholder="Condition Name" className="flex-1 border rounded p-2 text-sm" value={conditionForm.name || ''} onChange={e => setConditionForm({...conditionForm, name: e.target.value})} />
                <input type="date" className="border rounded p-2 text-sm" value={conditionForm.diagnosedDate || ''} onChange={e => setConditionForm({...conditionForm, diagnosedDate: e.target.value})} />
                <button onClick={addMedicalCondition} className="px-3 py-2 bg-blue-600 text-white rounded text-sm"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
                {formData.medicalHistory?.conditions.map(c => (
                    <span key={c.id} className="inline-flex items-center px-3 py-1 rounded-full bg-red-50 text-red-700 text-sm border border-red-100">
                        {c.name} ({c.diagnosedDate})
                        <button onClick={() => setFormData(prev => ({...prev, medicalHistory: {...prev.medicalHistory!, conditions: prev.medicalHistory?.conditions.filter(x => x.id !== c.id) || []}}))} className="ml-2 hover:text-red-900"><X className="h-3 w-3" /></button>
                    </span>
                ))}
                {(!formData.medicalHistory?.conditions || formData.medicalHistory.conditions.length === 0) && <span className="text-sm text-gray-400 italic">No conditions recorded</span>}
            </div>
        </div>

        {/* Allergies */}
        <div>
            <h4 className="text-sm font-bold text-gray-800 mb-3 uppercase tracking-wider">Allergies</h4>
             <div className="flex gap-2 mb-4">
                <input placeholder="Allergen" className="flex-1 border rounded p-2 text-sm" value={allergyForm.allergen || ''} onChange={e => setAllergyForm({...allergyForm, allergen: e.target.value})} />
                <input placeholder="Reaction" className="flex-1 border rounded p-2 text-sm" value={allergyForm.reaction || ''} onChange={e => setAllergyForm({...allergyForm, reaction: e.target.value})} />
                <button onClick={addAllergy} className="px-3 py-2 bg-blue-600 text-white rounded text-sm"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
                {formData.medicalHistory?.allergies.map(a => (
                    <span key={a.id} className="inline-flex items-center px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-sm border border-orange-100">
                        {a.allergen} - {a.reaction}
                         <button onClick={() => setFormData(prev => ({...prev, medicalHistory: {...prev.medicalHistory!, allergies: prev.medicalHistory?.allergies.filter(x => x.id !== a.id) || []}}))} className="ml-2 hover:text-orange-900"><X className="h-3 w-3" /></button>
                    </span>
                ))}
            </div>
        </div>

        {/* Medication */}
        <div>
            <h4 className="text-sm font-bold text-gray-800 mb-3 uppercase tracking-wider">Current Medication</h4>
             <div className="flex gap-2 mb-4">
                <input placeholder="Medication Name" className="flex-1 border rounded p-2 text-sm" value={medicationForm.name || ''} onChange={e => setMedicationForm({...medicationForm, name: e.target.value})} />
                <input placeholder="Dosage" className="w-24 border rounded p-2 text-sm" value={medicationForm.dosage || ''} onChange={e => setMedicationForm({...medicationForm, dosage: e.target.value})} />
                <button onClick={addMedication} className="px-3 py-2 bg-blue-600 text-white rounded text-sm"><Plus className="h-4 w-4" /></button>
            </div>
            <ul className="divide-y divide-gray-100 border rounded-lg overflow-hidden">
                {formData.medicalHistory?.medications.map(m => (
                    <li key={m.id} className="p-3 bg-gray-50 flex justify-between items-center text-sm">
                        <span className="font-medium text-gray-900">{m.name} <span className="text-gray-500 font-normal">({m.dosage})</span></span>
                         <button onClick={() => setFormData(prev => ({...prev, medicalHistory: {...prev.medicalHistory!, medications: prev.medicalHistory?.medications.filter(x => x.id !== m.id) || []}}))} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </li>
                ))}
            </ul>
        </div>
    </div>
  );

  const renderBenefitsTab = () => {
    const policy = policies.find(p => p.id === formData.policyId);
    if (!policy) return <div className="text-center py-10 text-gray-500">Please select a policy in the Product tab to view benefits.</div>;
    
    // Member Name logic for display
    const selectedPerson = familyMembers.find(f => f.id === selectedMemberId);

    return (
        <div className="space-y-4 animate-in fade-in">
            {/* Single Member Selection Dropdown */}
            <div className="flex justify-between items-center mb-4">
                <div className="relative">
                    <select 
                        className="appearance-none bg-white border border-gray-300 text-gray-700 py-2 px-4 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white focus:border-teal-500 text-sm min-w-[200px]"
                        value={selectedMemberId}
                        onChange={(e) => setSelectedMemberId(e.target.value)}
                    >
                        {familyMembers.map(m => (
                            <option key={m.id} value={m.id}>{m.name} ({m.type})</option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                        <Filter className="h-4 w-4" />
                    </div>
                </div>
            </div>

            <div className="p-4 bg-teal-50 border border-teal-100 rounded-lg">
                <h3 className="font-bold text-teal-900">{policy.name}</h3>
                <div className="text-sm text-teal-700 mt-1">
                    <p>Annual Limit: {policy.currency} {policy.coverageLimit.toLocaleString()}</p>
                    {selectedPerson && (
                        <p className="mt-1 font-semibold flex items-center">
                            <CheckCircle className="h-3 w-3 mr-1"/>
                            Viewing individual benefits for: {selectedPerson.name}
                        </p>
                    )}
                </div>
            </div>
            <div className="grid grid-cols-1 gap-4">
                {policy.benefits.map((pb, idx) => {
                     const bDetail = benefits.find(b => b.id === pb.benefitId);
                     return (
                         <div key={idx} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg bg-white">
                            <div>
                                <p className="font-medium text-gray-900">{bDetail?.name || pb.benefitId}</p>
                                <p className="text-xs text-gray-500">{bDetail?.description}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-gray-900">
                                    {bDetail?.limitType === 'Amount' ? '$' : ''}{pb.limit}{bDetail?.limitType === 'Percentage' ? '%' : ''}
                                </p>
                                <p className="text-xs text-gray-400">Limit (Per Person)</p>
                            </div>
                         </div>
                     );
                })}
            </div>
        </div>
    );
  };

  const renderClaimsTab = () => {
      // 1. Get all claims associated with this policy/member ID
      const allClaims = MOCK_CLAIMS.filter(c => c.memberId === formData.id);
      
      // 2. Filter STRICTLY based on selected dropdown
      const selectedPerson = familyMembers.find(f => f.id === selectedMemberId);
      
      const filteredClaims = allClaims.filter(c => {
          if (!selectedPerson) return false;
          // Note: Mock data uses 'patientName'. Using strict name matching for now.
          return c.patientName.toLowerCase() === selectedPerson.name.toLowerCase();
      });

      return (
          <div className="space-y-4 animate-in fade-in">
              {/* Single Member Selection Dropdown */}
              <div className="flex justify-between items-center mb-4">
                  <div className="relative">
                      <select 
                          className="appearance-none bg-white border border-gray-300 text-gray-700 py-2 px-4 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-white focus:border-teal-500 text-sm min-w-[200px]"
                          value={selectedMemberId}
                          onChange={(e) => setSelectedMemberId(e.target.value)}
                      >
                          {familyMembers.map(m => (
                              <option key={m.id} value={m.id}>{m.name} ({m.type})</option>
                          ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                          <Filter className="h-4 w-4" />
                      </div>
                  </div>
              </div>

              {filteredClaims.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 border-2 border-dashed border-gray-100 rounded-lg">
                      No claims history found for {selectedPerson?.name || 'selected member'}.
                  </div>
              ) : (
                  <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                          <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                              <tr>
                                  <th className="px-4 py-2">Date</th>
                                  <th className="px-4 py-2">Patient</th>
                                  <th className="px-4 py-2">Provider</th>
                                  <th className="px-4 py-2">Diagnosis</th>
                                  <th className="px-4 py-2">Amount</th>
                                  <th className="px-4 py-2">Status</th>
                              </tr>
                          </thead>
                          <tbody>
                              {filteredClaims.map(c => (
                                  <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                                      <td className="px-4 py-2">{c.serviceDate}</td>
                                      <td className="px-4 py-2 font-medium">{c.patientName}</td>
                                      <td className="px-4 py-2">{c.providerName}</td>
                                      <td className="px-4 py-2">{c.diagnosisCode}</td>
                                      <td className="px-4 py-2 font-medium">${c.amountBilled}</td>
                                      <td className="px-4 py-2">
                                          <span className={`text-xs px-2 py-1 rounded-full ${c.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>{c.status}</span>
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              )}
          </div>
      );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex flex-col h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
         <div className="flex items-center">
             <button onClick={onCancel} className="mr-4 text-gray-500 hover:text-gray-800">
                 <ArrowLeft className="h-5 w-5" />
             </button>
             <div>
                 <h2 className="text-lg font-bold text-gray-900">{formData.id ? `Edit Member: ${formData.firstName} ${formData.lastName}` : 'New Membership Application'}</h2>
                 <p className="text-xs text-gray-500">{formData.id || 'Draft'}</p>
             </div>
         </div>
         <div className="flex gap-3">
             <button onClick={onCancel} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-medium">Cancel</button>
             <button onClick={() => handleSaveWrapper(formData)} disabled={isSaving} className="flex items-center px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 text-sm font-medium shadow-sm disabled:opacity-50">
                 {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                 Save Changes
             </button>
         </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-100 flex flex-col overflow-y-auto">
            <div className="p-4 space-y-1">
                {tabs.map((tab, idx) => (
                    <button
                        key={idx}
                        onClick={() => setActiveTab(idx)}
                        className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                            activeTab === idx ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <tab.icon className={`h-5 w-5 mr-3 ${activeTab === idx ? 'text-teal-600' : 'text-gray-400'}`} />
                        {tab.label}
                    </button>
                ))}
            </div>
            {formData.id && (
                <div className="mt-auto p-4 border-t border-gray-100">
                   <div className="text-xs text-gray-400 uppercase font-semibold mb-2">Member Audit</div>
                   <div className="text-xs text-gray-500">Last updated: {new Date().toLocaleDateString()}</div>
                </div>
            )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
            <div className="max-w-4xl mx-auto">
                {activeTab === 0 && renderPersonalTab()}
                {activeTab === 1 && renderProductTab()}
                {activeTab === 2 && renderDependantsTab()}
                {activeTab === 3 && renderMedicalHistoryTab()}
                {activeTab === 4 && renderBenefitsTab()}
                {activeTab === 5 && renderClaimsTab()}
            </div>
        </main>
      </div>
    </div>
  );
};

export default MemberForm;
