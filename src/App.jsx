import { useCallback, useEffect, useMemo, useState } from "react";
import { Waiting, letters } from "./lib/entrance.jsx";
import { localStore } from "./store/local";
import { client, supabaseStore } from "./store/supabase";
import Desk from "./ui/Desk.jsx";
import Door from "./ui/Door.jsx";

const TRYING = "justnext-trying";
const wasTrying = () => {
  try {
    return localStorage.getItem(TRYING) === "1";
  } catch {
    return false;
  }
};

export default function App() {
  const [session, setSession] = useState(client ? undefined : null); // undefined while we find out
  const [recovering, setRecovering] = useState(false);
  const [trying, setTrying] = useState(wasTrying);
  const [lettered, setLettered] = useState(false);

  useEffect(() => {
    letters.then(() => setLettered(true));
  }, []);

  useEffect(() => {
    if (!client) return undefined;
    client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const tryOut = useCallback((on) => {
    try {
      if (on) localStorage.setItem(TRYING, "1");
      else localStorage.removeItem(TRYING);
    } catch {
      /* fine */
    }
    setTrying(on);
  }, []);

  const id = session?.user.id;
  const store = useMemo(() => (id ? supabaseStore() : localStore()), [id]);

  if (session === undefined) return <Waiting />;
  if (session && !recovering) {
    const { email, user_metadata: about } = session.user;
    return (
      <Desk
        key={id}
        store={store}
        user={{ email, name: about?.name }}
        onLeave={() => {
          tryOut(false);
          client.auth.signOut();
        }}
      />
    );
  }
  if (trying && !recovering)
    return <Desk key="trying" store={store} user={null} canJoin={!!client} onLeave={() => tryOut(false)} />;
  if (!lettered) return <Waiting />;
  return (
    <Door
      auth={client?.auth}
      recovering={recovering}
      onRecovered={() => setRecovering(false)}
      onTry={() => tryOut(true)}
    />
  );
}
