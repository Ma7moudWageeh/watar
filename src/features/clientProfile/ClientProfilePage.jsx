import React, { useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getClientEffectiveStatus } from '../../utils/dateFormat';
import { useClientProfileData } from './hooks/useClientProfileData';
import { useSubscriptionActions } from './hooks/useSubscriptionActions';
import { useBodyProgress } from './hooks/useBodyProgress';
import { useProfileMutations } from './hooks/useProfileMutations';
import { ProfileHeader } from './components/ProfileHeader';
import { PersonalDetailsCard } from './components/PersonalDetailsCard';
import { OutstandingBalanceCard } from './components/OutstandingBalanceCard';
import { ActiveSubscriptionCard } from './components/ActiveSubscriptionCard';
import { SubscriptionsHistoryTable } from './components/SubscriptionsHistoryTable';
import { PaymentsHistoryTable } from './components/PaymentsHistoryTable';
import { BodyProgressCard } from './components/BodyProgressCard';
import { ProfileModals } from './components/ProfileModals';

const ClientProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { t, isRTL } = useLanguage();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const isOwner = user?.role?.toLowerCase() === 'owner';
  const canDeleteSub = isOwner;

  const profileData = useClientProfileData(id);
  const {
    client, packages, loading, activeTab, setActiveTab,
    photoUrl, photoBroken, setPhotoBroken, photoUploading,
    fileInputRef, handleBack, fetchClient,
    handleFileSelected, triggerFileInput,
  } = profileData;

  const subActions = useSubscriptionActions({
    client, fetchClient, canDeleteSub, userRole: user?.role, setToastMessage: profileData.setToastMessage,
  });
  const {
    selectedSubToEdit, handleFreeze, handleUnfreeze,
    handleOpenEditSub, handleDeleteSub, handleReprintPayment,
  } = subActions;

  const bodyProgress = useBodyProgress({ fetchClient, setToastMessage: profileData.setToastMessage });
  const { showWeightModal, setShowWeightModal, handleDeleteBodyProgress } = bodyProgress;

  const mutations = useProfileMutations({
    client, isOwner, userRole: user?.role, fetchClient,
    setShowSubModal: subActions.setShowSubModal,
    setSelectedSubToEdit: subActions.setSelectedSubToEdit,
    setToastMessage: profileData.setToastMessage, navigate,
  });
  const { setShowEditModal, setIsDebtModalOpen, setShowDeleteModal, setPurgeFinancials } = mutations;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400">{t('clients.profile.loadingProfile')}</div></div>;
  if (!client) return (
    <div className="flex flex-col items-center justify-center h-64 space-y-4">
      <p className="text-slate-400">{t('clients.profile.notFound')}</p>
      <button onClick={handleBack} className="text-[#CCFF00] hover:text-orange-300 flex items-center gap-2">
        <BackArrow className="w-4 h-4" /> {t('common.actions.back')}
      </button>
    </div>
  );

  let activeSub = client.activeSubscription;
  if (activeSub) {
    const profileStatus = client.client_status || activeSub.computed_status || activeSub.status;
    activeSub = { ...activeSub, status: profileStatus === 'expired' && activeSub.status === 'frozen' ? 'frozen' : (activeSub.status === 'frozen' ? 'frozen' : profileStatus) };
  }
  if (client.subscriptionHistory) {
    client.subscriptionHistory = client.subscriptionHistory.map((s) => ({ ...s, status: s.computed_status || s.status }));
  }
  const profileStatus = getClientEffectiveStatus({ ...client, activeSubscription: activeSub });

  return (
    <div className="space-y-6">
      <ProfileHeader
        client={client} activeSub={activeSub} isOwner={isOwner} onBack={handleBack}
        onEditClient={() => setShowEditModal(true)}
        onDeleteClient={() => { setPurgeFinancials(false); setShowDeleteModal(true); }}
        onOpenSubModal={() => subActions.setShowSubModal(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PersonalDetailsCard
          client={client} activeSub={activeSub} profileStatus={profileStatus}
          photoUrl={photoUrl} photoBroken={photoBroken} photoUploading={photoUploading}
          fileInputRef={fileInputRef} onPhotoClick={(e) => { e.stopPropagation(); if (photoUrl && !photoBroken) profileData.setShowImageModal(true); else triggerFileInput(e); }}
          onFileSelected={handleFileSelected} setPhotoBroken={setPhotoBroken}
        />

        <div className="lg:col-span-2 space-y-4">
          <OutstandingBalanceCard remainingDebt={client.remaining_debt} onSettleBalance={() => setIsDebtModalOpen(true)} />
          <ActiveSubscriptionCard
            activeSub={activeSub}
            onOpenFreezeModal={() => { subActions.setFreezeReason(''); subActions.setFreezeMode('timed'); subActions.setFreezeDays('7'); subActions.setFreezeError(''); subActions.setShowFreezeModal(true); }}
            onUnfreeze={handleUnfreeze}
          />

          <div>
            <div className="flex gap-1 bg-brand-panel p-1 rounded border border-[#2a2c2c] w-fit mb-4">
              {[
                { id: 'subscriptions', label: t('clients.profile.tabSubscriptions') },
                { id: 'payments', label: t('clients.profile.tabPayments') },
                { id: 'weight', label: t('clients.profile.tabBodyProgress') },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    activeTab === tab.id ? 'bg-[#202222] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >{tab.label}</button>
              ))}
            </div>

            {activeTab === 'subscriptions' && (
              <SubscriptionsHistoryTable
                subscriptionHistory={client.subscriptionHistory}
                canDeleteSub={canDeleteSub}
                onEditSub={handleOpenEditSub}
                onDeleteSub={handleDeleteSub}
              />
            )}
            {activeTab === 'payments' && <PaymentsHistoryTable payments={client.payments} onReprintPayment={handleReprintPayment} />}
            {activeTab === 'weight' && (
              <BodyProgressCard
                bodyProgress={client.bodyProgress}
                onOpenWeightModal={() => setShowWeightModal(true)}
                onDeleteEntry={handleDeleteBodyProgress}
              />
            )}
          </div>
        </div>
      </div>

      <ProfileModals
        client={client} packages={packages} activeSub={activeSub}
        profileData={profileData} subActions={subActions} mutations={mutations}
        bodyProgress={bodyProgress}
      />
    </div>
  );
};

export default ClientProfilePage;
