import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

const readValue = (params, key, defaultValue) => {
  const rawValue = params.get(key);

  if (rawValue === null) return defaultValue;

  if (typeof defaultValue === "number") {
    const value = Number(rawValue);
    if (!Number.isFinite(value)) return defaultValue;
    if (key.toLowerCase().includes("page") && (!Number.isInteger(value) || value < 1)) {
      return defaultValue;
    }
    return value;
  }

  if (typeof defaultValue === "boolean") {
    if (rawValue === "true") return true;
    if (rawValue === "false") return false;
    return defaultValue;
  }

  return rawValue;
};

const readState = (params, defaults) =>
  Object.fromEntries(
    Object.entries(defaults).map(([key, defaultValue]) => [
      key,
      readValue(params, key, defaultValue),
    ]),
  );

export default function useUrlQueryState(defaults) {
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultsRef = useRef(defaults);
  const paramsRef = useRef(new URLSearchParams(searchParams));

  useEffect(() => {
    paramsRef.current = new URLSearchParams(searchParams);
  }, [searchParams]);

  const state = readState(searchParams, defaults);

  const setState = useCallback(
    (keyOrUpdates, nextValue) => {
      const currentState = readState(paramsRef.current, defaultsRef.current);
      let updates;

      if (typeof keyOrUpdates === "string") {
        updates = {
          [keyOrUpdates]:
            typeof nextValue === "function"
              ? nextValue(currentState[keyOrUpdates])
              : nextValue,
        };
      } else {
        updates =
          typeof keyOrUpdates === "function"
            ? keyOrUpdates(currentState)
            : keyOrUpdates;
      }

      const nextState = { ...currentState, ...updates };
      const nextParams = new URLSearchParams(paramsRef.current);

      Object.entries(defaultsRef.current).forEach(([key, defaultValue]) => {
        const value = nextState[key];

        if (
          value === undefined ||
          value === null ||
          Object.is(value, defaultValue)
        ) {
          nextParams.delete(key);
        } else {
          nextParams.set(key, String(value));
        }
      });

      paramsRef.current = nextParams;
      setSearchParams(nextParams, { replace: true });
    },
    [setSearchParams],
  );

  return [state, setState];
}
