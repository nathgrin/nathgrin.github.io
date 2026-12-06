let db = null;
let woord = null;
let correctanswer = null;
let stem = "v1"

const sqlPromise = initSqlJs({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/${file}`
    });


document.addEventListener("DOMContentLoaded", async () => {
    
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

  await nieuwwoord();
});


function playAudio(audio){
  return new Promise(res=>{
    audio.play()
    audio.onended = res
  })
}

function sleep(milliseconds) {
  var start = new Date().getTime();
  for (var i = 0; i < 1e7; i++) {
    if ((new Date().getTime() - start) > milliseconds){
      break;
    }
  }
}

async function leesvoorperletter() {
    // Todo: Make sure this can only be called once at a time.
    const randomWoord = woord[1];

    for (let i = 0; i < randomWoord.length; i++) {
        const letter = randomWoord.charAt(i);
        klank = db.exec(`SELECT * FROM klanken WHERE klank='${letter}'`)[0].values[0];
        audiopath = db.exec(`SELECT * FROM klankpaths WHERE klankref=${klank[0]} AND stem='${stem}'`)[0].values[0][1];
        console.log(audiopath);
        const audio = new Audio(`./${audiopath}`);
        await playAudio(audio);
        sleep(1200)
    }
    

};

async function antwoord() {
    // Get the selected radio button
    const selectedOption = document.querySelector('input[name="layout"]:checked');

    if (!selectedOption) {
        return;
    }

    // Check if the selected option is correct
    if (selectedOption.value === String.fromCharCode(64 + correctanswer)) {
        goedfout.innerHTML = "<img src='./img/wdp.jpg' alt='Goed'> Goed zo!";
        audiopath = db.exec(`SELECT * FROM uitspraak WHERE woordref=${woord[0]} AND stem='${stem}'`);
        if (audiopath.length > 0) {
            audiopath = audiopath[0].values[Math.floor(Math.random() * audiopath[0].values.length)][1];
        }
        else {
            console.error(`No audio found for the selected word ${woord[1]} and stem ${stem}.`);
            return
        }
        console.log(audiopath);
        const audio = new Audio(`./${audiopath}`);
        await playAudio(audio);
    } else {
        goedfout.innerHTML = "<img style='width: 100px; height: auto;' src='./img/opnieuw.png' alt='Fout'> Probeer opnieuw!";
    }

};


async function nieuwwoord() {


        woord = db.exec("SELECT * FROM woorden ORDER BY RANDOM() LIMIT 1")[0].values[0];
        console.log(woord);
        const randomWoord = woord[1];

        const plaatje = db.exec(`SELECT * FROM plaatjes WHERE woordref=${woord[0]} ORDER BY RANDOM() LIMIT 1`)[0].values[0];
        console.log(plaatje);

        const anderePlaatjes = db.exec(`SELECT * FROM plaatjes WHERE woordref!=${woord[0]} ORDER BY RANDOM() LIMIT 2`)[0].values;
        console.log(anderePlaatjes);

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

        thewoord.textContent = randomWoord ?? "Oeps";



};


