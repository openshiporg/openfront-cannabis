import { mergeSchemas } from "@graphql-tools/schema";
import type { GraphQLSchema } from "graphql";
import redirectToInit from "./redirectToInit";
import runCannabisOnboarding, { dismissCannabisOnboarding, provisionStaffAuthority } from "./onboarding";
import { cannabisCommandReceipt, cannabisSaleReceipt } from "./receipts";
import { receiveCannabisPackage, postCannabisInventoryEvent, recordCannabisCountCorrection, releasePackageHold } from "./inventory";
import { publicCannabisMenu, publicCannabisStorefrontSettings, submitCannabisCustomerIntake, recordEligibilityDecision } from "./public";
import { cannabisCartAllocationQuote, createCustomerPickupCart, createPosCannabisCart, addCannabisCartLine, cancelCannabisCart, finalizeCannabisSale, voidCannabisSale } from "./commerce";
import { configureCannabisProduct, configureRegister, openRegisterShift, closeRegisterShift, recordCashMovement, approveCashVariance, refundCannabisSale, recordComplianceIncident, transitionComplianceIncident, amendCannabisProduct, revokeStaffCredential, amendRegister, renewCannabisAuthority, activateIntegrationInstallation, recordStateInboxEvent, recordReconciliationRun, approveReconciliationRun, linkTenderPaymentProvider, connectCardPaymentProvider } from "./operations";
import cannabisOperationsWorkspace from "./workspace";
import { cannabisCartPreparation, transitionCannabisCartPreparation } from "./fulfillment";
import { cannabisStorefrontSettingsWorkspace, configureCannabisStorefrontSettings, setCannabisStorefrontCover } from "./storefrontSettings";
import { amendCannabisPremisesDetails, amendCannabisRulePack } from "./rulePack";
import { changeStaffPermissions, setStaffTemporaryPassword } from "./staffAccess";
import { exposeRuleErrors } from "./ruleErrors";
import { advanceRecallCase, openRecallCase, placePackageHold, recordPackageLabResult, recordPackagePotency, releaseCannabisPackage } from "./custody";
import { checkInCannabisCustomer } from "./customers";
import { cannabisSalesExport } from "./salesExport";
import { cannabisStateReportExport } from "./stateReportExport";
import { cancelCannabisPickupOrder, cannabisPickupOptions, cannabisPickupOrder, cannabisPickupQuote, placeCannabisPickupOrder } from "./onlineOrders";
import { cannabisCustomerAccount, changeCannabisCustomerPassword, registerCannabisCustomer, updateCannabisCustomerProfile } from "./customerAccounts";

const graphql = String.raw;

export function extendGraphqlSchema(baseSchema: GraphQLSchema) {
  return mergeSchemas({
    schemas: [baseSchema],
    typeDefs: graphql`
      type Query {
        redirectToInit: Boolean
        publicCannabisMenu: JSON!
        cannabisPickupOptions: JSON!
        cannabisPickupOrder(reference: String!, proof: String!): JSON!
        cannabisPickupQuote(items: JSON!): JSON!
        cannabisSalesExport(from: String!, to: String!): JSON!
        cannabisStateReportExport(kind: String!, from: String!, to: String!): JSON!
        cannabisCustomerAccount: JSON
        publicCannabisStorefrontSettings: JSON!
        cannabisOperationsWorkspace(section: String!, options: JSON): JSON!
        cannabisStorefrontSettingsWorkspace: JSON!
        cannabisCartPreparation(cartId: ID!): JSON!
        cannabisCartAllocationQuote(input: JSON!): JSON!
        cannabisCommandReceipt(input: JSON!): JSON!
        cannabisSaleReceipt(saleId: ID!): JSON!
      }
      type Mutation {
        placeCannabisPickupOrder(input: JSON!): JSON!
        cancelCannabisPickupOrder(reference: String!, proof: String!): JSON!
        registerCannabisCustomer(input: JSON!): JSON!
        updateCannabisCustomerProfile(input: JSON!): JSON!
        changeCannabisCustomerPassword(currentPassword: String!, newPassword: String!): JSON!
        runCannabisOnboarding(input: JSON!): JSON!
        dismissCannabisOnboarding: JSON!
        transitionComplianceIncident(input: JSON!): JSON!
        amendCannabisProduct(input: JSON!, photo: Upload): JSON!
        setCannabisStorefrontCover(input: JSON!, photo: Upload): JSON!
        revokeStaffCredential(input: JSON!): JSON!
        amendRegister(input: JSON!): JSON!
        renewCannabisAuthority(input: JSON!): JSON!
        amendCannabisRulePack(input: JSON!): JSON!
        amendCannabisPremisesDetails(input: JSON!): JSON!
        placePackageHold(input: JSON!): JSON!
        openRecallCase(input: JSON!): JSON!
        advanceRecallCase(input: JSON!): JSON!
        recordPackageLabResult(input: JSON!): JSON!
        recordPackagePotency(input: JSON!): JSON!
        releaseCannabisPackage(input: JSON!): JSON!
        recordCannabisCountCorrection(input: JSON!): JSON!
        checkInCannabisCustomer(input: JSON!): JSON!
        setStaffTemporaryPassword(input: JSON!): JSON!
        changeStaffPermissions(input: JSON!): JSON!
        configureCannabisStorefrontSettings(input: JSON!): JSON!
        provisionStaffAuthority(input: JSON!): JSON!
        submitCannabisCustomerIntake(input: JSON!): JSON!
        recordEligibilityDecision(input: JSON!): JSON!
        receiveCannabisPackage(input: JSON!): JSON!
        postCannabisInventoryEvent(input: JSON!): JSON!
        releasePackageHold(input: JSON!): JSON!
        createCustomerPickupCart(input: JSON!): JSON!
        createPosCannabisCart(input: JSON!): JSON!
        transitionCannabisCartPreparation(input: JSON!): JSON!
        addCannabisCartLine(input: JSON!): JSON!
        cancelCannabisCart(input: JSON!): JSON!
        finalizeCannabisSale(input: JSON!): JSON!
        configureCannabisProduct(input: JSON!): JSON!
        configureRegister(input: JSON!): JSON!
        linkTenderPaymentProvider(input: JSON!): JSON!
        connectCardPaymentProvider(input: JSON!): JSON!
        openRegisterShift(input: JSON!): JSON!
        closeRegisterShift(input: JSON!): JSON!
        approveCashVariance(input: JSON!): JSON!
        recordCashMovement(input: JSON!): JSON!
        refundCannabisSale(input: JSON!): JSON!
        voidCannabisSale(input: JSON!): JSON!
        recordComplianceIncident(input: JSON!): JSON!
        activateIntegrationInstallation(input: JSON!): JSON!
        recordStateInboxEvent(input: JSON!): JSON!
        recordReconciliationRun(input: JSON!): JSON!
        approveReconciliationRun(input: JSON!): JSON!
      }
    `,
    resolvers: {
      Query: exposeRuleErrors({ cannabisSalesExport, cannabisStateReportExport, cannabisPickupOptions, cannabisPickupOrder, cannabisPickupQuote, cannabisCustomerAccount, redirectToInit, publicCannabisMenu, publicCannabisStorefrontSettings, cannabisOperationsWorkspace, cannabisStorefrontSettingsWorkspace, cannabisCartPreparation, cannabisCartAllocationQuote, cannabisCommandReceipt, cannabisSaleReceipt }),
      Mutation: exposeRuleErrors({
        placeCannabisPickupOrder,
        cancelCannabisPickupOrder,
        registerCannabisCustomer,
        updateCannabisCustomerProfile,
        changeCannabisCustomerPassword,
        runCannabisOnboarding,
        dismissCannabisOnboarding,
        transitionComplianceIncident,
        amendCannabisProduct,
        revokeStaffCredential,
        amendRegister,
        renewCannabisAuthority,
        amendCannabisRulePack,
        amendCannabisPremisesDetails,
        placePackageHold,
        openRecallCase,
        advanceRecallCase,
        recordPackageLabResult,
        recordPackagePotency,
        releaseCannabisPackage,
        recordCannabisCountCorrection,
        checkInCannabisCustomer,
        setStaffTemporaryPassword,
        changeStaffPermissions,
        configureCannabisStorefrontSettings,
        setCannabisStorefrontCover,
        provisionStaffAuthority,
        submitCannabisCustomerIntake,
        recordEligibilityDecision,
        receiveCannabisPackage,
        postCannabisInventoryEvent,
        releasePackageHold,
        createCustomerPickupCart,
        createPosCannabisCart,
        transitionCannabisCartPreparation,
        addCannabisCartLine,
        cancelCannabisCart,
        finalizeCannabisSale,
        configureCannabisProduct,
        configureRegister,
        linkTenderPaymentProvider,
        connectCardPaymentProvider,
        openRegisterShift,
        closeRegisterShift,
        approveCashVariance,
        recordCashMovement,
        refundCannabisSale,
        voidCannabisSale,
        recordComplianceIncident,
        activateIntegrationInstallation,
        recordStateInboxEvent,
        recordReconciliationRun,
        approveReconciliationRun,
      }),
    },
  });
}
