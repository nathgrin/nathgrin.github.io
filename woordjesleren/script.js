let db = null;
let woord = null;
let correctanswer = null;
let stem = "g1"
let voorlezen = false;
let lowerlevel = 1;
let upperlevel = 3;

const correctsounds = ["applause.mp3","applause2.mp3","applausecheer.mp3","jippie.mp3","letsgo.mp3","popwow.mp3","retro_arcade_lvlup.mp3","wee.mp3","wee2.mp3","wee3.mp3","whoo.mp3","woohoo.mp3","wow.mp3","wow2.mp3","ya.mp3","yay.mp3","yeehaw.mp3"]

const sqlPromise = initSqlJs({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/${file}`
    });


document.addEventListener("DOMContentLoaded", startup);

async function startup() {
    
    try {
        // output.textContent = "Loading woordjes.db...";
        const cacheBuster = `?cacheBuster=${Date.now()}`;
        const [SQL, response] = await Promise.all([
            sqlPromise,
            fetch(`./woordjes.db${cacheBuster}`)
        ]);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} while fetching woordjes.db`);
        }

        if (db) db.close();
        const bytes = new Uint8Array(await response.arrayBuffer());
        db = new SQL.Database(bytes);
    } catch (err) {
        console.error(err);
    }

    lowerlevelchange();
    upperlevelchange();
    stemchange();

  await nieuwwoord();
}

function lowerlevelchange () {
  val = document.getElementById("lowerlevel").value;
  if (val > upperlevel) {
    document.getElementById("lowerlevel").value = lowerlevel;
  } else {
    lowerlevel = val;
  }
  // document.querySelector("#text").innerHTML = "You selected " + lowerlevel + "!";
};
function upperlevelchange () {
  val = document.getElementById("upperlevel").value;
  if (val < lowerlevel) {
    document.getElementById("upperlevel").value = upperlevel;
  } else {
    upperlevel = val;
  }
  // document.querySelector("#text").innerHTML = "You selected " + upperlevel + "!";
}

function stemchange (){
  stem = document.getElementById("stem").value;
  console.log(stem);
  // document.querySelector("#text").innerHTML = "You selected " + stem + "!";
}

function playAudio(audio){
    return new Promise(res=>{
      audio.play()
      audio.onended = res
    })
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function leesvoorperletter() {
    // Todo: Make sure this can only be called once at a time.
    if (!voorlezen) {
      voorlezen = true;
      const randomWoord = woord[1];
      let stressed = woord[1];
      thewoord = document.getElementById("thewoord");

      for (let i = 0; i < randomWoord.length; i++) {
          const letter = randomWoord.charAt(i);
          klank = db.exec(`SELECT * FROM klanken WHERE klank='${letter}'`)[0].values[0];
          console.log(klank);
          audiopath = db.exec(`SELECT * FROM klankpaths WHERE klankref=${klank[0]} AND stem='${stem}'`)[0].values[0][1];
          // console.log(audiopath);
          const audio = new Audio(`./${audiopath}`);

          stressed = ""
          for (let j=0; j<randomWoord.length;j++ ){
            if (i==j){
              stressed = stressed + "<strong>"+randomWoord.charAt(j)+"</strong>";
            } else {
              stressed = stressed + randomWoord.charAt(j);
            }
          }
          // console.log(stressed);
          thewoord.innerHTML = stressed;

          await playAudio(audio);
          await sleep(300);
      }
      thewoord.innerHTML = randomWoord;
      voorlezen = false;
    }

};


function getRandomCorrectSound() {
  return correctsounds[Math.floor(Math.random() * correctsounds.length)];
}

async function antwoord() {
    // Get the selected radio button
    const selectedOption = document.querySelector('input[name="layout"]:checked');

    if (!selectedOption) {
        return;
    }

    // Check if the selected option is correct
    if (selectedOption.value === String.fromCharCode(64 + correctanswer)) { // Correct
      if (!voorlezen) {
        voorlezen = true;
        let img_path = "'./img/wdp.jpeg'";
        goedfout.innerHTML = "<img class='img-goedfout' src=" +img_path+ "alt='Goed'> <span>Goed</span><br><span>zo!</span>";
        
        
        audiopath = db.exec(`SELECT * FROM uitspraak WHERE woordref=${woord[0]} AND stem='${stem}'`);
        if (audiopath.length > 0) {
            audiopath = audiopath[0].values[Math.floor(Math.random() * audiopath[0].values.length)][1];
            if (!await fileExists(`./${audiopath}`)) {
                console.error(`Audio file ${audiopath} does not exist for the selected word ${woord[1]} and stem ${stem}.`);
                audiopath = 'audio/correct/'+getRandomCorrectSound();
            }
        }
        else {
            audiopath = 'audio/correct/'+getRandomCorrectSound();
            console.error(`No audio found for the selected word ${woord[1]} and stem ${stem}.`);
        }
        // console.log(audiopath);
        const audio = new Audio(`./${audiopath}`);
        await playAudio(audio);
        await(sleep(100));
        const audiojippie = new Audio('audio/correct/'+getRandomCorrectSound());
        await playAudio(audiojippie);
        
        voorlezen = false;
      }
    } else { // Incorrect
        let img_path = "'./img/hmm.png'";
        goedfout.innerHTML = "<img class='img-goedfout' src=" +img_path+ "alt='Fout'> <span>Probeer</span><br><span>opnieuw!</span>";
    }

};

async function fileExists(url) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (err) {
    return false; // network error, CORS failure, etc.
  }
}

async function gennewwoord() {
      let check = false;
      let plaatje = null;
      while (!check) {
        woord = db.exec( "SELECT * FROM woorden WHERE level BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 1",  [lowerlevel, upperlevel])[0].values[0];
        console.log(woord);
        
        plaatje = db.exec(`SELECT * FROM plaatjes WHERE woordref=${woord[0]} ORDER BY RANDOM() LIMIT 1`)[0].values[0];
        console.log(plaatje);
        check = await fileExists(`./${plaatje[1]}`);
      }
      return plaatje;
}

async function genandereplaatjes() {
    let check = false;
    let anderePlaatjes = null;
    while (!check) {
        anderePlaatjes = db.exec(`SELECT * FROM plaatjes WHERE woordref!=${woord[0]} ORDER BY RANDOM() LIMIT 2`)[0].values;
        console.log(anderePlaatjes);
        check = await fileExists(`./${anderePlaatjes[0][1]}`) && await fileExists(`./${anderePlaatjes[1][1]}`);
    }
    return anderePlaatjes;
}

async function nieuwwoord() {


        const plaatje = await gennewwoord();
        const randomWoord = woord[1];


        const anderePlaatjes = await genandereplaatjes();

        correctanswer = Math.floor(Math.random() * (3 - 1 + 1)) + 1;

        // Reset stuff
        document.querySelectorAll('input[name="layout"]').forEach((input) => {
            input.checked = false;
        });
        goedfout.textContent = "";

        // Outputs

        if (correctanswer === 1) {
          document.getElementById("imgA").style.backgroundImage = `url('./${plaatje[1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
        } else if (correctanswer === 2) {
          document.getElementById("imgA").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${plaatje[1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
        } else if (correctanswer === 3) {
          document.getElementById("imgA").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${plaatje[1]}')`;
        }

        document.getElementById("thewoord").textContent = randomWoord ?? "Oeps";



};


