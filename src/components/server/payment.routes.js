import API_CLIENT from "./config";

export const createPaymentOrder = async ({ productId, productType }) => {
  const response = await API_CLIENT.post("/api/payments/orders", {
    productId,
    productType,
  });
  return response.data;
};

export const verifyPayment = async ({ orderId, paymentId, signature, intentId }) => {
  const response = await API_CLIENT.post("/api/payments/verify", {
    orderId,
    paymentId,
    signature,
    intentId,
  });
  return response.data;
};
