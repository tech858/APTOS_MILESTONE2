import React from 'react';
// import { ZKYCProcess } from "zkyc-sdk-package";
import { ZKYCProcess } from "@/zkycprocess";

export default function KYCButton(apiKey) {
  const handleKYC = async () => {
    try {
      await ZKYCProcess({
        apiKey: apiKey.apiKey,
        failurePage: "http://localhost:3000/",
        pendingPage: "http://localhost:3000/",
      });
    } catch (error) {
      console.error('KYC initiation failed:', error);
      alert('Failed to start KYC process. Please try again.');
    }
  };

  return <button className="w-full bg-white text-black rounded-xl py-3"onClick={handleKYC}>Start KYC Verification</button>;}