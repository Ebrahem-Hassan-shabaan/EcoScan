import { useLocalSearchParams } from "expo-router";
import FarmScreen from "@/screens/farm-screen";

export default function MemberFarm() {
  const { userId, userName } = useLocalSearchParams<{ userId: string; userName: string }>();
  return (
    <FarmScreen
      viewUserId={userId ? parseInt(userId, 10) : undefined}
      viewUserName={userName || "Member"}
    />
  );
}
