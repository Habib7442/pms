import * as admin from "@/actions/admin";
import * as patients from "@/actions/patients";
import * as staff from "@/actions/staff";
import * as demo from "@/lib/demo/actions";
import { DEMO_MODE } from "@/lib/demo/config";

/**
 * Actions for client components. Normally these are the server actions; in demo mode they are
 * replaced by versions that use the browser's local storage.
 */
export const searchPatients: typeof patients.searchPatients = DEMO_MODE ? demo.searchPatients : patients.searchPatients;
export const registerPatient: typeof patients.registerPatient = DEMO_MODE ? demo.registerPatient : patients.registerPatient;
export const updatePatient: typeof patients.updatePatient = DEMO_MODE ? demo.updatePatient : patients.updatePatient;
export const recordVisit: typeof patients.recordVisit = DEMO_MODE ? demo.recordVisit : patients.recordVisit;
export const updateVisit: typeof patients.updateVisit = DEMO_MODE ? demo.updateVisit : patients.updateVisit;
export const deleteVisit: typeof patients.deleteVisit = DEMO_MODE ? demo.deleteVisit : patients.deleteVisit;
export const uploadPatientFile: typeof patients.uploadPatientFile = DEMO_MODE ? demo.uploadPatientFile : patients.uploadPatientFile;
export const deletePatientFile: typeof patients.deletePatientFile = DEMO_MODE ? demo.deletePatientFile : patients.deletePatientFile;
export const getPatientFileUrl: typeof patients.getPatientFileUrl = DEMO_MODE ? demo.getPatientFileUrl : patients.getPatientFileUrl;

export const toggleStaffStatus: typeof admin.toggleStaffStatus = DEMO_MODE ? demo.toggleStaffStatus : admin.toggleStaffStatus;
export const updateStaffRole: typeof admin.updateStaffRole = DEMO_MODE ? demo.updateStaffRole : admin.updateStaffRole;
export const createStaffUser: typeof admin.createStaffUser = DEMO_MODE ? demo.createStaffUser : admin.createStaffUser;
export const resetStaffPassword: typeof admin.resetStaffPassword = DEMO_MODE ? demo.resetStaffPassword : admin.resetStaffPassword;

export const updateStaffProfile: typeof staff.updateStaffProfile = DEMO_MODE ? demo.updateStaffProfile : staff.updateStaffProfile;
