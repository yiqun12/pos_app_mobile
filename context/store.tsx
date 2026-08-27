import { useAuth } from "@/context/auth";
import {
  createStore,
  subscribeStore,
  subscribeStoreList,
} from "@/lib/firestore/repositories/store";
import type { Store, StoreSummary } from "@/lib/firestore/types";
import { GUEST_DEFAULT_STORE_INPUT } from "@/lib/pos/createStoreDefaults";
import { resolveInitialStoreSelection } from "@/lib/pos/storeSelection";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const STORAGE_KEY = "@pos:currentStoreId";

interface StoreSelectionContextType {
  storeList: StoreSummary[];
  currentStoreId: string | null;
  setCurrentStoreId: (id: string | null) => Promise<void>;
  reloadStoreList: () => Promise<void>;
  isLoading: boolean;
  error: Error | null;
}

interface StoreDocumentContextType {
  storeData: Store | null;
  storeLoading: boolean;
  storeError: Error | null;
}

const StoreSelectionContext = createContext<StoreSelectionContextType | undefined>(
  undefined
);
const StoreDocumentContext = createContext<StoreDocumentContextType | undefined>(
  undefined
);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const userUid = user?.uid ?? null;
  const isGuest = user?.isGuest ?? false;

  const [storeList, setStoreList] = useState<StoreSummary[]>([]);
  const [currentStoreId, setCurrentStoreIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [storeData, setStoreData] = useState<Store | null>(null);
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeError, setStoreError] = useState<Error | null>(null);

  const guestStoreBootstrapRef = useRef(false);
  const storeListKeyRef = useRef("");

  const setCurrentStoreId = useCallback(async (id: string | null) => {
    setCurrentStoreIdState(id);
    if (id) await AsyncStorage.setItem(STORAGE_KEY, id);
    else await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const applyStoreSelection = useCallback(async (list: StoreSummary[]) => {
    const stored = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const nextStoreId = resolveInitialStoreSelection(list, stored);
    setCurrentStoreIdState(nextStoreId);
    if (nextStoreId) {
      await AsyncStorage.setItem(STORAGE_KEY, nextStoreId).catch(() => {});
    } else if (stored) {
      await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (isAuthenticated && userUid) {
      setIsLoading(true);
      setError(null);

      const unsub = subscribeStoreList(
        userUid,
        (list) => {
          if (
            list.length === 0 &&
            isGuest &&
            !guestStoreBootstrapRef.current
          ) {
            guestStoreBootstrapRef.current = true;
            setIsLoading(true);
            void createStore(userUid, GUEST_DEFAULT_STORE_INPUT, [])
              .then((storeId) => setCurrentStoreId(storeId))
              .catch((err) => {
                guestStoreBootstrapRef.current = false;
                setError(err instanceof Error ? err : new Error(String(err)));
                setStoreList([]);
                setIsLoading(false);
              });
            return;
          }

          void (async () => {
            const listKey = list.map((store) => store.id).join("|");
            if (listKey !== storeListKeyRef.current) {
              storeListKeyRef.current = listKey;
              await applyStoreSelection(list);
            }
            if (!active) return;
            setStoreList(list);
            setIsLoading(false);
          })().catch((err) => {
            if (!active) return;
            setError(err instanceof Error ? err : new Error(String(err)));
            setIsLoading(false);
          });
        },
        (err) => {
          if (!active) return;
          setError(err);
          setIsLoading(false);
        }
      );

      return () => {
        active = false;
        unsub();
      };
    }

    guestStoreBootstrapRef.current = false;
    storeListKeyRef.current = "";
    setStoreList([]);
    setCurrentStoreIdState(null);
    setStoreData(null);
    setStoreLoading(false);
    setStoreError(null);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, [isAuthenticated, userUid, isGuest, setCurrentStoreId, applyStoreSelection]);

  useEffect(() => {
    if (!userUid || !currentStoreId) {
      setStoreData(null);
      setStoreLoading(false);
      setStoreError(null);
      return;
    }

    setStoreLoading(true);
    const unsub = subscribeStore(
      userUid,
      currentStoreId,
      (data) => {
        setStoreData(data);
        setStoreLoading(false);
        setStoreError(null);
      },
      (err) => {
        setStoreData(null);
        setStoreLoading(false);
        setStoreError(err);
      }
    );

    return unsub;
  }, [userUid, currentStoreId]);

  const reloadStoreList = useCallback(async () => {
    // Dummy implementation as updates are realtime
  }, []);

  const selectionValue = useMemo(
    () => ({
      storeList,
      currentStoreId,
      setCurrentStoreId,
      reloadStoreList,
      isLoading,
      error,
    }),
    [storeList, currentStoreId, setCurrentStoreId, reloadStoreList, isLoading, error]
  );

  const documentValue = useMemo(
    () => ({
      storeData,
      storeLoading,
      storeError,
    }),
    [storeData, storeLoading, storeError]
  );

  return (
    <StoreSelectionContext.Provider value={selectionValue}>
      <StoreDocumentContext.Provider value={documentValue}>
        {children}
      </StoreDocumentContext.Provider>
    </StoreSelectionContext.Provider>
  );
}

export function useStoreSelection() {
  const ctx = useContext(StoreSelectionContext);
  if (!ctx) throw new Error("useStoreSelection must be used within StoreProvider");
  return ctx;
}

export function useStoreDocument() {
  const ctx = useContext(StoreDocumentContext);
  if (!ctx) throw new Error("useStoreDocument must be used within StoreProvider");
  return ctx;
}
