import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { usePackages } from './hooks/usePackages';
import { useStaff } from './hooks/useStaff';
import { useTemplates } from './hooks/useTemplates';
import { useBackup } from './hooks/useBackup';
import { useTelegram } from './hooks/useTelegram';
import { useReceiptBranding } from './hooks/useReceiptBranding';
import { useOwnerSecurity } from './hooks/useOwnerSecurity';
import { SettingsHeader } from './components/SettingsHeader';
import { SettingsTabBar } from './components/SettingsTabBar';
import { LanguageSettingsCard } from './components/LanguageSettingsCard';
import { StaffReadOnlyBanner } from './components/StaffReadOnlyBanner';
import { SystemInfoSection } from './components/SystemInfoSection';
import { PackagesTab } from './packages/PackagesTab';
import { StaffTab } from './staff/StaffTab';
import { WhatsAppTab } from './whatsapp/WhatsAppTab';
import { BackupTab } from './backup/BackupTab';
import { ReceiptBrandingTab } from './receipt/ReceiptBrandingTab';
import { PackageFormModal } from './packages/PackageFormModal';
import { PackageDeleteModal } from './packages/PackageDeleteModal';
import { LinkedRecordsModal } from './packages/LinkedRecordsModal';
import { AddStaffModal } from './staff/AddStaffModal';
import { RestoreConfirmModal } from './backup/RestoreConfirmModal';
import { FactoryResetModal } from './backup/FactoryResetModal';

const SettingsPage = () => {
  const { user } = useContext(AuthContext);
  const isOwner = user?.role?.toLowerCase() === 'owner';

  const [activeTab, setActiveTab] = useState('packages');

  const packagesHook = usePackages({ isOwner });
  const staffHook = useStaff({ user, isOwner });
  const templatesHook = useTemplates();
  const backupHook = useBackup({ user, isOwner, fetchPackages: packagesHook.fetchPackages });
  const telegramHook = useTelegram({ isOwner });
  const receiptBrandingHook = useReceiptBranding({ isOwner });
  const ownerSecurityHook = useOwnerSecurity({ user, isOwner });

  useEffect(() => {
    packagesHook.fetchPackages();
  }, []);

  useEffect(() => {
    if (activeTab === 'staff' && isOwner) {
      staffHook.fetchStaff();
      ownerSecurityHook.refreshTelegramLink();
    }
    if (activeTab === 'whatsapp') templatesHook.fetchWaTemplates();
    if (activeTab === 'receipt' && isOwner) receiptBrandingHook.fetchReceiptBranding();
    if (activeTab === 'backup') {
      backupHook.fetchAutoBackups();
      telegramHook.fetchTelegramConfig();
    }
  }, [activeTab]);

  return (
    <div className="space-y-6">
      <SettingsHeader activeTab={activeTab} isOwner={isOwner} onOpenAddPackage={() => packagesHook.openModal()} />
      <LanguageSettingsCard />
      <SettingsTabBar activeTab={activeTab} setActiveTab={setActiveTab} isOwner={isOwner} />
      <StaffReadOnlyBanner isOwner={isOwner} />

      {activeTab === 'packages' && <PackagesTab packagesHook={packagesHook} isOwner={isOwner} />}
      {activeTab === 'backup' && <BackupTab backupHook={backupHook} telegramHook={telegramHook} isOwner={isOwner} />}
      {activeTab === 'staff' && isOwner && (
        <StaffTab staffHook={staffHook} ownerSecurityHook={ownerSecurityHook} isOwner={isOwner} />
      )}
      {activeTab === 'whatsapp' && <WhatsAppTab templatesHook={templatesHook} />}
      {activeTab === 'receipt' && isOwner && (
        <ReceiptBrandingTab receiptBrandingHook={receiptBrandingHook} isOwner={isOwner} />
      )}

      <SystemInfoSection />

      <PackageFormModal
        isOpen={packagesHook.isModalOpen}
        isOwner={isOwner}
        editingPkg={packagesHook.editingPkg}
        formData={packagesHook.formData}
        formError={packagesHook.formError}
        onClose={() => packagesHook.setIsModalOpen(false)}
        onChange={packagesHook.handleFormChange}
        onSubmit={packagesHook.handleSubmit}
      />

      <RestoreConfirmModal
        isOpen={backupHook.isRestoreConfirmOpen}
        onClose={() => backupHook.setIsRestoreConfirmOpen(false)}
        onConfirm={backupHook.handleRestoreFullBackup}
      />

      <FactoryResetModal
        isOpen={backupHook.isFactoryResetOpen}
        isOwner={isOwner}
        phrase={backupHook.factoryResetPhrase}
        error={backupHook.factoryResetError}
        loading={backupHook.factoryResetLoading}
        onPhraseChange={backupHook.setFactoryResetPhrase}
        onClose={() => backupHook.setIsFactoryResetOpen(false)}
        onConfirm={backupHook.handleFactoryReset}
      />

      <AddStaffModal
        isOpen={staffHook.isStaffModalOpen}
        isOwner={isOwner}
        staffForm={staffHook.staffForm}
        staffFormError={staffHook.staffFormError}
        showStaffPassword={staffHook.showStaffPassword}
        setShowStaffPassword={staffHook.setShowStaffPassword}
        setStaffForm={staffHook.setStaffForm}
        onClose={() => staffHook.setIsStaffModalOpen(false)}
        onSubmit={staffHook.handleCreateAdmin}
      />

      <PackageDeleteModal
        isOpen={packagesHook.isDeleteModalOpen}
        isOwner={isOwner}
        pkgToDelete={packagesHook.pkgToDelete}
        deleteLoading={packagesHook.deleteLoading}
        onClose={() => {
          packagesHook.setIsDeleteModalOpen(false);
          packagesHook.setPkgToDelete(null);
        }}
        onConfirm={packagesHook.handleConfirmDeletePackage}
      />

      <LinkedRecordsModal
        modalState={packagesHook.linkedRecordsErrorModal}
        onClose={() => packagesHook.setLinkedRecordsErrorModal({ isOpen: false, pkg: null, message: '' })}
        onDeactivate={async (pkg) => {
          packagesHook.setLinkedRecordsErrorModal({ isOpen: false, pkg: null, message: '' });
          await packagesHook.handleToggle(pkg.id);
          packagesHook.setPackageMsg({ type: 'success', text: `Package "${pkg.title}" has been deactivated.` });
        }}
      />
    </div>
  );
};

export default SettingsPage;
