import { Alert } from 'heroui-native'

type WalletUiStatusAlertProps = {
  description: string
  status: 'danger' | 'success'
  title: string
  testID?: string
}

export function WalletUiStatusAlert({ description, status, testID, title }: WalletUiStatusAlertProps) {
  return (
    <Alert status={status} testID={testID}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{description}</Alert.Description>
      </Alert.Content>
    </Alert>
  )
}
