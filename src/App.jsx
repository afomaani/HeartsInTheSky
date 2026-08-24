import { useEffect, useRef, useState } from "react";
import "./App.css";

const GAME_WIDTH = 900;
const GAME_HEIGHT = 520;
const PLANE_X = 145;
const PLANE_W = 86;
const PLANE_H = 46;
const ITEM_SIZE = 44;
const MAX_BIRDS = 3;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function App() {
  //initializing all the game functionLities and variables
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [planeY, setPlaneY] = useState(330);
  const [score, setScore] = useState(0);
  const [birdHits, setBirdHits] = useState(0);
  const [speed, setSpeed] = useState(4.2);
  const [items, setItems] = useState([]);
  const keysRef = useRef({ up: false, down: false });
  const animationRef = useRef(null);
  const lastSpawnRef = useRef(0);
  const lastFrameRef = useRef(performance.now());
  const scoreRef = useRef(0);
  const speedRef = useRef(4.2);
  const planeYRef = useRef(330);
  const birdHitsRef = useRef(0);

//resets the game on restart or brand new game
  const resetGame = () => {
    setPlaneY(330);
    planeYRef.current = 330;
    setScore(0);
    scoreRef.current = 0;
    setBirdHits(0);
    birdHitsRef.current = 0;
    setSpeed(4.2);
    speedRef.current = 4.2;
    setItems([]);
    setGameOver(false);
    setGameStarted(true);
    lastSpawnRef.current = performance.now();
    lastFrameRef.current = performance.now();
  };

  useEffect(() => {
  //which key is being pressed down
    const handleKeyDown = (event) => {

//prevent default functionality of these keys
      if (["ArrowUp", "ArrowDown", " "].includes(event.key)) 
        event.preventDefault();

      if (event.key === "ArrowUp" || event.key.toLowerCase() === "w" || event.key === " ") {
        keysRef.current.up = true;
      }
      if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        keysRef.current.down = true;
      }
      if (event.key.toLowerCase() === "r" && gameOver) resetGame();
    };

//which key was just released
    const handleKeyUp = (event) => {
      if (event.key === "ArrowUp" || event.key.toLowerCase() === "w" || event.key === " ") {
        keysRef.current.up = false;
      }
      if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        keysRef.current.down = false;
      }
    };
//if a key is down(keydown), call handleKeyDown, and if a key is up(keyup), call handleKeyUp
    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp);
//return the results 
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameOver]);

  useEffect(() => {
    //don't do if the game ended or hasn't started
    if (!gameStarted || gameOver) return;

//everything in here should update on a frame-by-frame basis
    const loop = (now) => {
      //timedifference calculates time difference between frames in milliseconds and caps it at 2 to account for lagging
      const td = Math.min((now - lastFrameRef.current) / 16.67, 2);
      lastFrameRef.current = now;

      //y axis position of the plane, climbSpeed is 5.3 pixels * timedifference
      let nextY = planeYRef.current;
      const climbSpeed = 5.3 * td;

      //if an up key is pressed, move up (decrease y value since the origin is top left)
      if (keysRef.current.up) 
        nextY -= climbSpeed;
      //if a down key is pressed, move down (increase y value since the origin is top left)
      if (keysRef.current.down) 
        nextY += climbSpeed;

      //slight descend
      if (!keysRef.current.up && !keysRef.current.down) nextY += 0.45 * td;
      
      //caps the plane position to the game area
      nextY = clamp(nextY, 72, GAME_HEIGHT - PLANE_H - 42);
      planeYRef.current = nextY;  //update the plane calculation
      setPlaneY(nextY);           //update the physical plane position
      
      //adds progressive speed, starts at 4.2, caps at 11.4
      const liveSpeed = 4.2 + Math.min(scoreRef.current * 0.055, 7.2);
      speedRef.current = liveSpeed;  //update the speed calculation
      setSpeed(liveSpeed);           //update the physical speed display

      //spawn a new item (bird or heart) every 520ms to 1060ms, decreasing with score for difficulty
      const spawnEvery = Math.max(520, 1060 - scoreRef.current * 10);
      
      //triggers a new item to spawn depending on the time that has passed
      if (now - lastSpawnRef.current > spawnEvery) {
        lastSpawnRef.current = now;

        //randombly spawn a bird with probability of 34%
        const isBird = Math.random() < 0.34;
        const randomY = 95 + Math.random() * (GAME_HEIGHT - 190);
        
        //updates the array of birds and hearts with an obstacle id, obstacle type, and x and y position
        setItems((current) => {
          const updatedItems = [
          ...current, //spread(keep) the current obstacles in the array
          {
            id: `${now}-${Math.random()}`, //each obstacle has a unique id based on the time and a random number
            type: isBird ? "bird" : "heart", //isBird = false spawns a heart by default
            x: GAME_WIDTH + 30,  //start the obstacle offscreen
            y: randomY,
          },
        ];
            console.log("Items after spawning:", updatedItems); //output array into console log so i can see teehee

    return updatedItems;
      });
      }

      //vicinity around plane that determines collision
      const planeRect = {
        left: PLANE_X + 8,
        right: PLANE_X + PLANE_W - 8,
        top: nextY + 5,
        bottom: nextY + PLANE_H - 5,
      };

      setItems((current) => {
        const survivors = [];

        for (const item of current) {
          const moved = { ...item, x: item.x - liveSpeed * td };
          const itemRect = {
            left: moved.x + 5,
            right: moved.x + ITEM_SIZE - 5,
            top: moved.y + 5,
            bottom: moved.y + ITEM_SIZE - 5,
          };

          const collided =
            planeRect.left < itemRect.right &&
            planeRect.right > itemRect.left &&
            planeRect.top < itemRect.bottom &&
            planeRect.bottom > itemRect.top;

          if (collided) {
            if (moved.type === "heart") {
              scoreRef.current += 1;
              setScore(scoreRef.current);
            } else {
              birdHitsRef.current += 1;
              setBirdHits(birdHitsRef.current);

              if (birdHitsRef.current >= MAX_BIRDS) {
                setGameOver(true);
              }
            }
            continue;
          }

          if (moved.x > -ITEM_SIZE - 20) survivors.push(moved);
        }

        return survivors;
      });

      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [gameStarted, gameOver]);

  return (
    <main className="page-shell">
      <section className="game-card">
        <header className="topbar">
          <div>
            <p className="eyebrow">Southwest® in-flight game concept</p>
            <h1>Hearts in the Sky</h1>
          </div>

          <div className="stats" aria-label="Game stats">
            <div className="stat"><span>Hearts</span><strong>{score}</strong></div>
            <div className="stat"><span>Birds</span><strong>{birdHits}/{MAX_BIRDS}</strong></div>
            <div className="stat"><span>Speed</span><strong>{speed.toFixed(1)}x</strong></div>
          </div>
        </header>

        <div className="game-wrap">
          <div
            className="game-area"
            style={{ "--game-width": `${GAME_WIDTH}px`, "--game-height": `${GAME_HEIGHT}px` }}
            role="application"
            aria-label="Southwest airplane game"
          >
            <div className="sun" />
            <div className="cloud cloud-one" />
            <div className="cloud cloud-two" />
            <div className="cloud cloud-three" />
            <div className="city city-back" />
            <div className="runway" />

            <div className="plane" style={{ transform: `translate(${PLANE_X}px, ${planeY}px) rotate(-11deg)` }}>
              <div className="plane-body">
                <span className="plane-window w1" />
                <span className="plane-window w2" />
                <span className="plane-window w3" />
                <span className="plane-window w4" />
                <span className="plane-window w5" />
                <span className="plane-nose" />
                <span className="plane-tail" />
                <span className="plane-wing wing-top" />
                <span className="plane-wing wing-bottom" />
                <span className="heart-mark">♥</span>
              </div>
            </div>

            {items.map((item) => (
              <div
                key={item.id}
                className={`collectible ${item.type}`}
                style={{ transform: `translate(${item.x}px, ${item.y}px)` }}
              >
                {item.type === "heart" ? (
                  <div className="southwest-heart" aria-label="Southwest heart">
                    <span className="heart-icon">♥</span>
                    <span className="heart-stripe stripe-red" />
                    <span className="heart-stripe stripe-yellow" />
                    <span className="heart-stripe stripe-blue" />
                  </div>
                ) : (
                  <div className="bird-icon" aria-label="Bird obstacle"><span>⌁</span><span>⌁</span></div>
                )}
              </div>
            ))}

            {!gameStarted && (
              <div className="overlay">
                <div className="overlay-panel">
                  <p className="tiny-label">Ready for takeoff?</p>
                  <h2>Collect hearts. Dodge birds.</h2>
                  <p>Use <strong>↑ / W / Space</strong> to climb and <strong>↓ / S</strong> to descend. Three bird strikes ends the flight.</p>
                  <button onClick={resetGame}>Start Flight</button>
                </div>
              </div>
            )}

            {gameOver && (
              <div className="overlay game-over-overlay">
                <div className="overlay-panel">
                  <p className="tiny-label">Flight interrupted</p>
                  <h2>Three bird strikes!</h2>
                  <p>You collected <strong>{score}</strong> Southwest hearts. Press <strong>R</strong> or restart below.</p>
                  <button onClick={resetGame}>Fly Again</button>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="instructions">
          <span><kbd>↑</kbd> <kbd>W</kbd> <kbd>Space</kbd> climb</span>
          <span><kbd>↓</kbd> <kbd>S</kbd> descend</span>
          <span>Speed increases with every heart</span>
        </footer>
      </section>
    </main>
  );
}

export default App;
