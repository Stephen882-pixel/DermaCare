type Sms = {
  send: (phone: string, text: string) => Promise<void>
}

const simulatedSms: Sms = {
  send: async () => {},
}

export const sms = simulatedSms
