'use strict';
module.exports = async function (h) {
  // 1. checkOwnerExists before setup
  await h.call('checkOwnerExists before setup', 'auth:checkOwnerExists');

  // 2. setupOwner
  await h.call('setupOwner missing fields', 'auth:setupOwner', {});
  await h.call('setupOwner valid', 'auth:setupOwner', {
    fullName: 'Master Owner',
    username: 'owner',
    password: 'Password123!',
    masterPin: '1234'
  });
  await h.call('checkOwnerExists after setup', 'auth:checkOwnerExists');
  await h.call('setupOwner second call fails', 'auth:setupOwner', {
    fullName: 'Second Owner',
    username: 'owner2',
    password: 'Password123!',
    masterPin: '5678'
  });
  await h.dump('after-setup-owner');

  // 3. login
  await h.call('login correct', 'auth:login', { username: 'owner', password: 'Password123!' });
  await h.call('login wrong password', 'auth:login', { username: 'owner', password: 'WrongPassword' });
  await h.call('login unknown user', 'auth:login', { username: 'unknown_user', password: 'Password123!' });
  await h.call('login empty', 'auth:login', {});

  // 4. verifyPin
  await h.call('verifyPin correct', 'auth:verifyPin', { pin: '1234' });
  await h.call('verifyPin wrong', 'auth:verifyPin', { pin: '9999' });

  // 5. verifyCredentialsPin
  await h.call('verifyCredentialsPin correct', 'auth:verifyCredentialsPin', { username: 'owner', pin: '1234' });
  await h.call('verifyCredentialsPin wrong pin', 'auth:verifyCredentialsPin', { username: 'owner', pin: '0000' });
  await h.call('verifyCredentialsPin missing fields', 'auth:verifyCredentialsPin', {});

  // 6. resetPassword
  await h.call('resetPassword wrong pin', 'auth:resetPassword', {
    username: 'owner',
    newPassword: 'NewPassword123!',
    pin: '9999'
  });
  await h.call('resetPassword valid pin', 'auth:resetPassword', {
    username: 'owner',
    newPassword: 'NewPassword123!',
    pin: '1234'
  });
  await h.call('login with new password', 'auth:login', { username: 'owner', password: 'NewPassword123!' });
  await h.call('login with old password fails', 'auth:login', { username: 'owner', password: 'Password123!' });
  await h.dump('after-reset-password');

  // 7. getUsers
  await h.call('getUsers after reset', 'auth:getUsers');

  // 8. createAdmin
  await h.call('createAdmin as reception denied', 'auth:createAdmin', {
    fullName: 'Staff One',
    username: 'staff1',
    password: 'StaffPassword123!',
    requestingRole: 'reception'
  });
  await h.call('createAdmin as owner valid', 'auth:createAdmin', {
    fullName: 'Staff One',
    username: 'staff1',
    password: 'StaffPassword123!',
    requestingRole: 'owner'
  });
  await h.call('createAdmin duplicate username', 'auth:createAdmin', {
    fullName: 'Staff Duplicate',
    username: 'staff1',
    password: 'StaffPassword123!',
    requestingRole: 'owner'
  });
  await h.call('createAdmin empty fields', 'auth:createAdmin', {
    requestingRole: 'owner'
  });
  await h.call('getUsers confirms staff is reception', 'auth:getUsers');
  await h.dump('after-create-admin');

  // 9. login as the new staff
  await h.call('login as new staff', 'auth:login', { username: 'staff1', password: 'StaffPassword123!' });

  // 10. deleteUser
  await h.call('deleteUser unknown id', 'auth:deleteUser', { id: 9999, requestingRole: 'owner' });
  await h.call('deleteUser as reception denied', 'auth:deleteUser', { id: 2, requestingRole: 'reception' });
  await h.call('deleteUser owner account denied', 'auth:deleteUser', { id: 1, requestingRole: 'owner' });
  await h.call('deleteUser reception user as owner', 'auth:deleteUser', { id: 2, requestingRole: 'owner' });
  await h.call('getUsers after delete', 'auth:getUsers');
  await h.dump('after-delete-user');
};
