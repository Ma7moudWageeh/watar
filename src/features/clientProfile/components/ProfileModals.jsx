import React from 'react';
import SettleDebtModal from '../../../components/modals/SettleDebtModal';
import { EditClientModal } from './EditClientModal';
import { SubscriptionModal } from './SubscriptionModal';
import { EditSubscriptionModal } from './EditSubscriptionModal';
import { FreezeModal } from './FreezeModal';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { DeleteClientDialog } from './DeleteClientDialog';
import { DeleteSubscriptionDialog } from './DeleteSubscriptionDialog';
import { WeightModal } from './WeightModal';

export const ProfileModals = ({
  client,
  packages = [],
  activeSub,
  profileData,
  subActions,
  mutations,
  bodyProgress,
}) => {
  const {
    photoUrl,
    photoBroken,
    showImageModal,
    setShowImageModal,
    triggerFileInput,
    handleDeletePhoto,
    toastMessage,
  } = profileData;

  const {
    showSubModal,
    setShowSubModal,
    showFreezeModal,
    setShowFreezeModal,
    freezeMode,
    setFreezeMode,
    freezeDays,
    setFreezeDays,
    freezeReason,
    setFreezeReason,
    freezeError,
    freezing,
    handleFreeze,
    selectedSubToEdit,
    setSelectedSubToEdit,
    selectedSubToVoid,
    setSelectedSubToVoid,
    voidingSub,
    handleConfirmVoidSubscription,
  } = subActions;

  const {
    showEditModal,
    setShowEditModal,
    isDebtModalOpen,
    setIsDebtModalOpen,
    showDeleteModal,
    setShowDeleteModal,
    purgeFinancials,
    setPurgeFinancials,
    deletingClient,
    handleConfirmDeleteClient,
    handleSaveClient,
    handleSaveSubscription,
    handleSaveEditedSub,
    handleDebtSettled,
  } = mutations;

  const {
    showWeightModal,
    setShowWeightModal,
    handleSaveWeight,
  } = bodyProgress;

  return (
    <>
      {showEditModal && (
        <EditClientModal
          client={client}
          packages={packages}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveClient}
        />
      )}

      {showSubModal && (
        <SubscriptionModal
          client={client}
          packages={packages}
          isRenew={!!activeSub}
          onClose={() => setShowSubModal(false)}
          onSave={handleSaveSubscription}
        />
      )}

      {selectedSubToEdit && (
        <EditSubscriptionModal
          subscription={selectedSubToEdit}
          packages={packages}
          onClose={() => setSelectedSubToEdit(null)}
          onSave={handleSaveEditedSub}
        />
      )}

      <FreezeModal
        isOpen={showFreezeModal}
        onClose={() => setShowFreezeModal(false)}
        freezeMode={freezeMode}
        setFreezeMode={setFreezeMode}
        freezeDays={freezeDays}
        setFreezeDays={setFreezeDays}
        freezeReason={freezeReason}
        setFreezeReason={setFreezeReason}
        freezeError={freezeError}
        freezing={freezing}
        onFreeze={handleFreeze}
      />

      <PhotoLightboxModal
        isOpen={showImageModal}
        photoUrl={photoUrl}
        photoBroken={photoBroken}
        clientName={client?.name}
        onClose={() => setShowImageModal(false)}
        onDeletePhoto={handleDeletePhoto}
        onChangePhoto={triggerFileInput}
      />

      <DeleteClientDialog
        isOpen={showDeleteModal}
        clientName={client?.name}
        purgeFinancials={purgeFinancials}
        setPurgeFinancials={setPurgeFinancials}
        deletingClient={deletingClient}
        onClose={() => setShowDeleteModal(false)}
        onConfirmDelete={handleConfirmDeleteClient}
      />

      <DeleteSubscriptionDialog
        subscription={selectedSubToVoid}
        voidingSub={voidingSub}
        onClose={() => setSelectedSubToVoid(null)}
        onConfirmDelete={handleConfirmVoidSubscription}
      />

      {isDebtModalOpen && (
        <SettleDebtModal
          client={client}
          onClose={() => setIsDebtModalOpen(false)}
          onSettled={handleDebtSettled}
        />
      )}

      {showWeightModal && (
        <WeightModal
          client={client}
          onClose={() => setShowWeightModal(false)}
          onSave={handleSaveWeight}
        />
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 rounded-xl shadow-2xl backdrop-blur-md text-sm font-semibold">
          <span>✓</span> {toastMessage}
        </div>
      )}
    </>
  );
};

export default ProfileModals;
